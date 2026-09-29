import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { isCommunicationTableMissing, interpolateTemplate, isValidEmail } from "./manual-email";
import {
  automaticRequestIdempotencyKey,
  lifecycleEventForStatus,
  qualifierForRequestEvent,
  statusLabelAr,
  templateKeyForRequestEvent,
  type AutomatedRequestEventKey,
} from "./request-automation";
import { businessTemplateByKey } from "./templates";

type RequestRow = {
  id: string;
  draft_token: string | null;
  name: string;
  email: string | null;
  service: string;
  status: string;
  assigned_to: string | null;
};

export type AutomaticCommunicationResult = {
  ok: boolean;
  status: "sent" | "suppressed" | "failed" | "duplicate" | "activation_pending" | "skipped";
  eventKey?: AutomatedRequestEventKey;
};

function userClient(accessToken: string) {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Supabase is not configured");
  return createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function authenticate(accessToken: string) {
  if (!accessToken) throw new Error("unauthenticated");
  const client = userClient(accessToken);
  const { data, error } = await client.auth.getUser(accessToken);
  if (error || !data.user) throw new Error("unauthenticated");
  return { client, user: data.user };
}

async function requirePermission(
  client: ReturnType<typeof userClient>,
  userId: string,
  permission: string,
) {
  const { data, error } = await client.rpc("has_permission", {
    _user_id: userId,
    _key: permission,
  });
  if (error || data !== true) throw new Error("forbidden");
}

async function communicationPersistenceAvailable(
  admin: ReturnType<typeof createClient>,
): Promise<boolean> {
  const { error } = await admin.from("communication_messages").select("id").limit(1);
  if (!error) return true;
  if (isCommunicationTableMissing(error)) return false;
  throw error;
}

function trustedVariables(request: RequestRow, assigneeName?: string) {
  return {
    customer_name: request.name.trim() || "عميل AMA",
    request_id: request.id,
    service_name: request.service.trim() || "خدمات AMA",
    assignee_name: assigneeName || "فريق AMA",
    status_label: statusLabelAr(request.status),
  };
}

function eventMatchesRequest(eventKey: AutomatedRequestEventKey, request: RequestRow): boolean {
  if (eventKey === "request_received") return request.status === "new";
  if (eventKey === "request_approved") return request.status === "qualified";
  if (eventKey === "request_assigned") {
    return request.status === "assigned" && request.assigned_to !== null;
  }
  if (eventKey === "request_completed") return request.status === "completed";
  return lifecycleEventForStatus(request.status) === "request_status_changed";
}

async function assigneeDisplayName(
  admin: ReturnType<typeof createClient>,
  userId: string | null,
): Promise<string | undefined> {
  if (!userId) return undefined;
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user) return undefined;
  const meta = data.user.user_metadata as Record<string, unknown> | null;
  const fullName = typeof meta?.["full_name"] === "string" ? meta["full_name"] : "";
  const name = typeof meta?.["name"] === "string" ? meta["name"] : "";
  return fullName || name || data.user.email?.split("@")[0] || undefined;
}

async function deliverAutomaticEvent(
  admin: ReturnType<typeof createClient>,
  request: RequestRow,
  eventKey: AutomatedRequestEventKey,
): Promise<AutomaticCommunicationResult> {
  if (!(await communicationPersistenceAvailable(admin))) {
    return { ok: false, status: "activation_pending", eventKey };
  }
  if (!eventMatchesRequest(eventKey, request)) {
    return { ok: false, status: "skipped", eventKey };
  }

  const recipient = request.email?.trim() ?? "";
  if (!isValidEmail(recipient)) return { ok: false, status: "skipped", eventKey };

  const templateKey = templateKeyForRequestEvent(eventKey);
  const template = businessTemplateByKey(templateKey);
  if (!template || !template.enabled || template.channel !== "email") {
    return { ok: false, status: "failed", eventKey };
  }

  const assigneeName =
    eventKey === "request_assigned"
      ? await assigneeDisplayName(admin, request.assigned_to)
      : undefined;
  const variables = trustedVariables(request, assigneeName);
  const missing = template.requiredVariables.filter(
    (key) => !variables[key as keyof typeof variables],
  );
  if (missing.length > 0) return { ok: false, status: "failed", eventKey };

  const qualifier = qualifierForRequestEvent(eventKey, request);
  const idempotencyKey = automaticRequestIdempotencyKey(eventKey, request.id, qualifier);
  const subject = interpolateTemplate(template.subject ?? "AMA", variables);
  const bodyPreview = interpolateTemplate(template.body, variables).slice(0, 1000);

  const { data: existing } = await admin
    .from("communication_messages")
    .select("id,status")
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();
  if (existing) return { ok: existing.status === "sent", status: "duplicate", eventKey };

  const { data: queued, error: queueError } = await admin
    .from("communication_messages")
    .insert({
      request_id: request.id,
      channel: "email",
      direction: "outbound",
      message_type: "automatic",
      event_key: eventKey,
      template_key: templateKey,
      recipient,
      subject,
      body_preview: bodyPreview,
      status: "queued",
      provider: "lovable-email",
      idempotency_key: idempotencyKey,
      created_by: null,
    })
    .select("id")
    .single();

  if (queueError) {
    if (queueError.code === "23505") {
      return { ok: true, status: "duplicate", eventKey };
    }
    return { ok: false, status: "failed", eventKey };
  }

  try {
    const { emailCommunicationAdapter } = await import("./email-adapter.server");
    const result = await emailCommunicationAdapter.send({
      recipient,
      templateKey,
      variables,
      idempotencyKey,
    });
    await admin
      .from("communication_messages")
      .update({
        status: result.status,
        provider: result.provider,
        provider_message_id: result.providerMessageId ?? null,
        sent_at: result.status === "sent" ? new Date().toISOString() : null,
        error_code: result.errorCode ?? null,
        error_message: result.errorMessage?.slice(0, 500) ?? null,
      })
      .eq("id", queued.id);
    return {
      ok: result.status === "sent",
      status:
        result.status === "sent"
          ? "sent"
          : result.status === "suppressed"
            ? "suppressed"
            : "failed",
      eventKey,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 500) : "provider_error";
    await admin
      .from("communication_messages")
      .update({ status: "failed", error_code: "provider_error", error_message: message })
      .eq("id", queued.id);
    return { ok: false, status: "failed", eventKey };
  }
}

export const emitSubmittedRequestCommunication = createServerFn({ method: "POST" })
  .validator((input: { draftToken: string }) => input)
  .handler(async ({ data }): Promise<AutomaticCommunicationResult> => {
    if (!/^[0-9a-f-]{36}$/i.test(data.draftToken)) {
      return { ok: false, status: "skipped" };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: request, error } = await (
      supabaseAdmin as unknown as ReturnType<typeof createClient>
    )
      .from("service_requests")
      .select("id,draft_token,name,email,service,status,assigned_to")
      .eq("draft_token", data.draftToken)
      .maybeSingle();
    if (error || !request) return { ok: false, status: "skipped" };
    return deliverAutomaticEvent(supabaseAdmin, request as RequestRow, "request_received");
  });

export const emitAdminRequestCommunication = createServerFn({ method: "POST" })
  .validator(
    (input: {
      accessToken: string;
      requestId: string;
      eventKey: Exclude<AutomatedRequestEventKey, "request_received">;
    }) => input,
  )
  .handler(async ({ data }): Promise<AutomaticCommunicationResult> => {
    if (!/^[0-9a-f-]{36}$/i.test(data.requestId)) return { ok: false, status: "skipped" };
    const { client, user } = await authenticate(data.accessToken);
    const permission =
      data.eventKey === "request_approved"
        ? "requests.approve"
        : data.eventKey === "request_assigned"
          ? "requests.assign"
          : "requests.update";
    await requirePermission(client, user.id, permission);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: request, error } = await (
      supabaseAdmin as unknown as ReturnType<typeof createClient>
    )
      .from("service_requests")
      .select("id,draft_token,name,email,service,status,assigned_to")
      .eq("id", data.requestId)
      .maybeSingle();
    if (error || !request) return { ok: false, status: "skipped", eventKey: data.eventKey };
    return deliverAutomaticEvent(supabaseAdmin, request as RequestRow, data.eventKey);
  });
