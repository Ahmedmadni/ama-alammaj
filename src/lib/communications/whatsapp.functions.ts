import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { canSendToRequest, isCommunicationTableMissing } from "./manual-email";
import { normalizeWhatsAppRecipient } from "./whatsapp";

type AuthInput = { accessToken: string };

export type WhatsAppRuntimeState = {
  providerConfigured: boolean;
  preferencesAvailable: boolean;
};

export type ManualWhatsAppSendResult = {
  ok: boolean;
  status:
    | "sent"
    | "failed"
    | "suppressed"
    | "provider_not_configured"
    | "activation_pending";
  message?: string;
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
  const client = userClient(accessToken);
  const { data, error } = await client.auth.getUser(accessToken);
  if (error || !data.user) throw new Error("unauthenticated");
  return { client, user: data.user };
}

async function hasRole(
  client: ReturnType<typeof userClient>,
  userId: string,
  role: "admin" | "manager" | "support",
) {
  const { data } = await client.rpc("has_role", { _user_id: userId, _role: role });
  return data === true;
}

async function elevated(client: ReturnType<typeof userClient>, userId: string) {
  const values = await Promise.all([
    hasRole(client, userId, "admin"),
    hasRole(client, userId, "manager"),
    hasRole(client, userId, "support"),
  ]);
  return values.some(Boolean);
}

async function tableAvailable(client: ReturnType<typeof createClient>, table: string) {
  const { error } = await client.from(table).select("id").limit(1);
  if (!error) return true;
  if (isCommunicationTableMissing(error) || error.code === "PGRST205" || error.code === "42P01") {
    return false;
  }
  throw error;
}

export const loadWhatsAppRuntimeState = createServerFn({ method: "POST" })
  .validator((input: AuthInput) => input)
  .handler(async ({ data }): Promise<WhatsAppRuntimeState> => {
    const { client } = await authenticate(data.accessToken);
    const { isWhatsAppServerConfigured } = await import("./whatsapp-adapter.server");
    const raw = client as unknown as ReturnType<typeof createClient>;
    const preferencesAvailable = await tableAvailable(raw, "communication_channel_preferences");
    return {
      providerConfigured: isWhatsAppServerConfigured(),
      preferencesAvailable,
    };
  });

export const sendManualCommunicationWhatsApp = createServerFn({ method: "POST" })
  .validator(
    (input: AuthInput & {
      requestId: string;
      attemptId: string;
      body: string;
    }) => input,
  )
  .handler(async ({ data }): Promise<ManualWhatsAppSendResult> => {
    if (
      !/^[0-9a-f-]{36}$/i.test(data.requestId) ||
      !/^[0-9a-f-]{36}$/i.test(data.attemptId) ||
      !data.body.trim() ||
      data.body.trim().length > 4096
    ) {
      return { ok: false, status: "failed", message: "invalid_message" };
    }

    const { client, user } = await authenticate(data.accessToken);
    const { data: canSend, error: permissionError } = await client.rpc("has_permission", {
      _user_id: user.id,
      _key: "communications.send",
    });
    if (permissionError || canSend !== true) throw new Error("forbidden");

    const raw = client as unknown as ReturnType<typeof createClient>;
    const messagesAvailable = await tableAvailable(raw, "communication_messages");
    const preferencesAvailable = await tableAvailable(raw, "communication_channel_preferences");
    if (!messagesAvailable || !preferencesAvailable) {
      return { ok: false, status: "activation_pending", message: "database_activation_pending" };
    }

    const { data: target, error: targetError } = await raw
      .from("service_requests")
      .select("id,name,email,phone,service,status,assigned_to")
      .eq("id", data.requestId)
      .maybeSingle();
    if (targetError || !target) {
      return { ok: false, status: "failed", message: "request_not_found" };
    }

    const isElevated = await elevated(client, user.id);
    if (!canSendToRequest(target, user.id, isElevated)) {
      return { ok: false, status: "failed", message: "request_not_operational_or_not_assigned" };
    }

    const recipient = normalizeWhatsAppRecipient(String(target.phone ?? ""));
    if (!recipient) return { ok: false, status: "failed", message: "recipient_unavailable" };

    const { data: preference } = await raw
      .from("communication_channel_preferences")
      .select("is_enabled")
      .eq("channel", "whatsapp")
      .eq("recipient", recipient)
      .maybeSingle();
    if (preference?.is_enabled === false) {
      return { ok: false, status: "suppressed", message: "recipient_opted_out" };
    }

    const idempotencyKey = `manual-whatsapp:${user.id}:${data.requestId}:${data.attemptId}`;
    const { data: existing } = await raw
      .from("communication_messages")
      .select("status,error_message")
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (existing) {
      return {
        ok: existing.status === "sent" || existing.status === "delivered" || existing.status === "read",
        status:
          existing.status === "sent" || existing.status === "delivered" || existing.status === "read"
            ? "sent"
            : existing.status === "suppressed"
              ? "suppressed"
              : "failed",
        message: existing.error_message ?? undefined,
      };
    }

    const { sendManualWhatsAppText } = await import("./whatsapp-adapter.server");
    const providerResult = await sendManualWhatsAppText({
      recipient,
      body: data.body.trim(),
    });

    await raw.from("communication_messages").insert({
      request_id: data.requestId,
      channel: "whatsapp",
      direction: "outbound",
      message_type: "manual",
      recipient,
      body_preview: data.body.trim().slice(0, 1000),
      status: providerResult.status,
      provider: providerResult.provider,
      provider_message_id: providerResult.providerMessageId ?? null,
      idempotency_key: idempotencyKey,
      created_by: user.id,
      sent_at: providerResult.status === "sent" ? new Date().toISOString() : null,
      error_code: providerResult.errorCode ?? null,
      error_message: providerResult.errorMessage?.slice(0, 500) ?? null,
    });

    return {
      ok: providerResult.status === "sent",
      status:
        providerResult.status === "sent"
          ? "sent"
          : providerResult.status === "provider_not_configured"
            ? "provider_not_configured"
            : "failed",
      message: providerResult.errorMessage,
    };
  });
