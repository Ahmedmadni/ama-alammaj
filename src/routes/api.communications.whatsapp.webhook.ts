import { createFileRoute } from "@tanstack/react-router";
import {
  isWhatsAppOptOutText,
  normalizeWhatsAppRecipient,
  verifyWhatsAppWebhookSignature,
  webhookStatusToDeliveryStatus,
} from "@/lib/communications/whatsapp";

type WebhookEnvelope = {
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{
          id?: string;
          from?: string;
          timestamp?: string;
          type?: string;
          text?: { body?: string };
        }>;
        statuses?: Array<{
          id?: string;
          status?: string;
          timestamp?: string;
          errors?: Array<{ code?: number | string; title?: string; message?: string }>;
        }>;
      };
    }>;
  }>;
};

async function processWebhook(payload: WebhookEnvelope) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as unknown as {
    from: (table: string) => {
      select: (columns: string) => any;
      insert: (value: unknown) => any;
      update: (value: unknown) => any;
      upsert: (value: unknown, options?: unknown) => any;
    };
  };

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      for (const statusItem of value?.statuses ?? []) {
        const providerId = statusItem.id;
        const status = webhookStatusToDeliveryStatus(statusItem.status ?? "");
        if (!providerId || !status) continue;

        const error = statusItem.errors?.[0];
        const update: Record<string, unknown> = {
          status,
          ...(status === "delivered" ? { delivered_at: new Date().toISOString() } : {}),
          ...(status === "read" ? { read_at: new Date().toISOString() } : {}),
          ...(status === "failed"
            ? {
                error_code: error?.code ? String(error.code) : "provider_failed",
                error_message: (error?.message ?? error?.title ?? "WhatsApp delivery failed").slice(
                  0,
                  500,
                ),
              }
            : {}),
        };

        await db
          .from("communication_messages")
          .update(update)
          .eq("provider_message_id", providerId)
          .eq("channel", "whatsapp");
      }

      for (const message of value?.messages ?? []) {
        const from = normalizeWhatsAppRecipient(message.from ?? "");
        const body = message.text?.body?.trim() ?? "";
        if (!from || !message.id) continue;

        let requestId: string | null = null;
        const { data: requests } = await db
          .from("service_requests")
          .select("id,phone")
          .order("created_at", { ascending: false })
          .limit(250);
        const match = (requests ?? []).find(
          (row: { id: string; phone: string | null }) =>
            normalizeWhatsAppRecipient(row.phone ?? "") === from,
        );
        requestId = match?.id ?? null;

        await db.from("communication_messages").upsert(
          {
            request_id: requestId,
            channel: "whatsapp",
            direction: "inbound",
            message_type: "inbound",
            recipient: from,
            body_preview: body.slice(0, 1000),
            status: "delivered",
            provider: "whatsapp-cloud",
            provider_message_id: message.id,
            idempotency_key: `whatsapp-inbound:${message.id}`,
            created_by: null,
            metadata: {
              provider_timestamp: message.timestamp ?? null,
              provider_type: message.type ?? "unknown",
            },
          },
          { onConflict: "idempotency_key", ignoreDuplicates: true },
        );

        if (body && isWhatsAppOptOutText(body)) {
          await db.from("communication_channel_preferences").upsert(
            {
              channel: "whatsapp",
              recipient: from,
              is_enabled: false,
              source: "inbound_opt_out",
              opted_out_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            { onConflict: "channel,recipient" },
          );
        }
      }
    }
  }
}

export const Route = createFileRoute("/api/communications/whatsapp/webhook")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const url = new URL(request.url);
        const mode = url.searchParams.get("hub.mode");
        const token = url.searchParams.get("hub.verify_token");
        const challenge = url.searchParams.get("hub.challenge");
        const expected = process.env["WHATSAPP_WEBHOOK_VERIFY_TOKEN"];
        if (mode === "subscribe" && expected && token === expected && challenge) {
          return new Response(challenge, { status: 200 });
        }
        return new Response("Forbidden", { status: 403 });
      },
      POST: async ({ request }) => {
        const appSecret = process.env["WHATSAPP_APP_SECRET"];
        if (!appSecret) return new Response("Not configured", { status: 503 });

        const rawBody = await request.text();
        if (
          !verifyWhatsAppWebhookSignature(
            rawBody,
            request.headers.get("x-hub-signature-256"),
            appSecret,
          )
        ) {
          return new Response("Invalid signature", { status: 401 });
        }

        let payload: WebhookEnvelope;
        try {
          payload = JSON.parse(rawBody) as WebhookEnvelope;
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }

        try {
          await processWebhook(payload);
          return new Response("EVENT_RECEIVED", { status: 200 });
        } catch {
          return new Response("Webhook processing failed", { status: 500 });
        }
      },
    },
  },
});
