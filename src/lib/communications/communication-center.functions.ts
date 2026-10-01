/* eslint-disable @typescript-eslint/no-explicit-any, prettier/prettier */
import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import {
  buildManualEmailIdempotencyKey,
  canSendToRequest,
  isCommunicationTableMissing,
  isValidEmail,
  type CommunicationRequestTarget,
} from "./manual-email";

export type CommunicationHistoryItem = {
  id: string;
  request_id: string | null;
  channel: string;
  message_type: string;
  event_key: string | null;
  template_key: string | null;
  recipient: string;
  subject: string | null;
  status: string;
  created_by: string | null;
  created_at: string;
};

export type CommunicationCenterData = {
  persistenceAvailable: boolean;
  targets: CommunicationRequestTarget[];
  history: CommunicationHistoryItem[];
};

export type ManualEmailSendResult = {
  ok: boolean;
  status: "sent" | "suppressed" | "failed" | "activation_pending";
  message?: string | undefined;
  persistencePending?: boolean;
};

type AuthInput = { accessToken: string };
type SendInput = AuthInput & {
  requestId: string;
  attemptId: string;
  subject: string;
  body: string;
  templateKey?: string;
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

async function persistenceAvailable(client: ReturnType<typeof userClient>) {
  const db = client as any;
  const { error } = await db.from("communication_messages").select("id").limit(1);
  if (!error) return true;
  if (isCommunicationTableMissing(error)) return false;
  throw error;
}

async function hasRole(client: ReturnType<typeof userClient>, userId: string, role: string) {
  const { data } = await (client as any).rpc("has_role", { _user_id: userId, _role: role });
  return data === true;
}

async function isElevated(client: ReturnType<typeof userClient>, userId: string) {
  const roles = await Promise.all([
    hasRole(client, userId, "admin"),
    hasRole(client, userId, "manager"),
    hasRole(client, userId, "support"),
  ]);
  return roles.some(Boolean);
}

async function requireSendPermission(client: ReturnType<typeof userClient>, userId: string) {
  const { data, error } = await (client as any).rpc("has_permission", {
    _user_id: userId,
    _key: "communications.send",
  });
  if (error || data !== true) throw new Error("forbidden");
}

export const loadCommunicationCenterData = createServerFn({ method: "POST" })
  .validator((input: AuthInput) => input)
  .handler(async ({ data }): Promise<CommunicationCenterData> => {
    const { client, user } = await authenticate(data.accessToken);
    const available = await persistenceAvailable(client);
    if (!available) return { persistenceAvailable: false, targets: [], history: [] };

    const elevated = await isElevated(client, user.id);
    const db = client as any;
    const { data: requestRows } = await db
      .from("service_requests")
      .select("id,name,email,phone,service,status,assigned_to")
      .order("created_at", { ascending: false })
      .limit(250);

    const targets = ((requestRows ?? []) as CommunicationRequestTarget[]).filter((target) =>
      canSendToRequest(target, user.id, elevated),
    );

    const { data: historyRows } = await db
      .from("communication_messages")
      .select("id,request_id,channel,message_type,event_key,template_key,recipient,subject,status,created_by,created_at")
      .order("created_at", { ascending: false })
      .limit(200);

    return {
      persistenceAvailable: true,
      targets,
      history: (historyRows ?? []) as CommunicationHistoryItem[],
    };
  });

export const sendManualCommunicationEmail = createServerFn({ method: "POST" })
  .validator((input: SendInput) => input)
  .handler(async ({ data }): Promise<ManualEmailSendResult> => {
    if (!/^[0-9a-f-]{36}$/i.test(data.requestId) || !/^[0-9a-f-]{36}$/i.test(data.attemptId)) {
      return { ok: false, status: "failed", message: "invalid_request" };
    }
    const subject = data.subject.trim();
    const body = data.body.trim();
    if (!subject || subject.length > 180 || !body || body.length > 10000) {
      return { ok: false, status: "failed", message: "invalid_message" };
    }

    const { client, user } = await authenticate(data.accessToken);
    if (!(await persistenceAvailable(client))) {
      return { ok: false, status: "activation_pending", message: "database_activation_pending" };
    }
    await requireSendPermission(client, user.id);

    const db = client as any;
    const { data: target, error: targetError } = await db
      .from("service_requests")
      .select("id,name,email,service,status,assigned_to")
      .eq("id", data.requestId)
      .maybeSingle();
    if (targetError || !target) return { ok: false, status: "failed", message: "request_not_found" };

    const elevated = await isElevated(client, user.id);
    if (!canSendToRequest(target as CommunicationRequestTarget, user.id, elevated)) {
      return { ok: false, status: "failed", message: "request_not_operational_or_not_assigned" };
    }
    const recipient = String(target.email ?? "").trim();
    if (!isValidEmail(recipient)) return { ok: false, status: "failed", message: "recipient_unavailable" };

    const idempotencyKey = buildManualEmailIdempotencyKey(user.id, data.requestId, data.attemptId);
    const { data: existing } = await db
      .from("communication_messages")
      .select("status,error_message")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (existing) {
      return {
        ok: existing.status === "sent",
        status: existing.status === "suppressed" ? "suppressed" : existing.status === "sent" ? "sent" : "failed",
        message: existing.error_message ?? undefined,
      };
    }

    const { sendManualCommunicationEmail: sendProviderEmail } = await import("./email-adapter.server");
    const providerResult = await sendProviderEmail({
      recipient,
      subject,
      body,
      idempotencyKey,
      ...(data.templateKey ? { templateKey: data.templateKey } : {}),
    });

    const now = new Date().toISOString();
    const { error: insertError } = await db.from("communication_messages").insert({
      request_id: data.requestId,
      channel: "email",
      direction: "outbound",
      message_type: "manual",
      template_key: data.templateKey ?? null,
      recipient,
      subject,
      body_preview: body.slice(0, 1000),
      status: providerResult.status,
      provider: providerResult.provider,
      provider_message_id: providerResult.providerMessageId ?? null,
      idempotency_key: idempotencyKey,
      created_by: user.id,
      sent_at: providerResult.status === "sent" ? now : null,
      error_code: providerResult.errorCode ?? null,
      error_message: providerResult.errorMessage?.slice(0, 500) ?? null,
    });

    if (insertError) {
      return {
        ok: providerResult.status === "sent",
        status:
          providerResult.status === "suppressed"
            ? "suppressed"
            : providerResult.status === "sent"
              ? "sent"
              : "failed",
        message: providerResult.errorMessage,
        persistencePending: true,
      };
    }

    return {
      ok: providerResult.status === "sent",
      status:
        providerResult.status === "suppressed"
          ? "suppressed"
          : providerResult.status === "sent"
            ? "sent"
            : "failed",
      message: providerResult.errorMessage,
    };
  });
