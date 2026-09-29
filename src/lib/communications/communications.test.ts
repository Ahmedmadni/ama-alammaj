import { describe, expect, test } from "bun:test";
import { COMMUNICATION_EVENTS } from "./events";
import { dispatchCommunication } from "./dispatcher";
import {
  buildManualEmailIdempotencyKey,
  canSendToRequest,
  isCommunicationTableMissing,
  isValidEmail,
  resolveManualEmailDraft,
} from "./manual-email";
import {
  automaticRequestIdempotencyKey,
  lifecycleEventForStatus,
  qualifierForRequestEvent,
  templateKeyForRequestEvent,
} from "./request-automation";
import { BUSINESS_COMMUNICATION_TEMPLATES } from "./templates";
import { whatsappCommunicationAdapter } from "./whatsapp-adapter";
import {
  isWhatsAppOptOutText,
  normalizeWhatsAppRecipient,
  webhookStatusToDeliveryStatus,
} from "./whatsapp";

const fakeEmailAdapter = {
  channel: "email" as const,
  async send() {
    return { status: "sent" as const, provider: "test-email" };
  },
};

const target = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "عميل تجريبي",
  email: "customer@example.com",
  phone: "+966500000000",
  service: "استشارة إدارية",
  status: "assigned",
  assigned_to: "user-1",
};

describe("communication center architecture", () => {
  test("event keys are unique and declare required variables", () => {
    const keys = COMMUNICATION_EVENTS.map((event) => event.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const event of COMMUNICATION_EVENTS) {
      expect(Array.isArray(event.requiredVariables)).toBe(true);
      expect(event.defaultChannels.length).toBeGreaterThan(0);
    }
  });

  test("business templates point to known events", () => {
    const eventKeys = new Set(COMMUNICATION_EVENTS.map((event) => event.key));
    for (const template of BUSINESS_COMMUNICATION_TEMPLATES) {
      expect(eventKeys.has(template.eventKey)).toBe(true);
      expect(template.key.length).toBeGreaterThan(0);
    }
  });

  test("automatic dispatch requires idempotency", async () => {
    const result = await dispatchCommunication(
      {
        eventKey: "request_received",
        channel: "email",
        recipient: "customer@example.com",
        templateKey: "request-received-email-ar",
        variables: {},
        idempotencyKey: "",
      },
      { email: fakeEmailAdapter },
    );
    expect(result.status).toBe("failed");
    expect(result.errorCode).toBe("missing_idempotency_key");
  });

  test("WhatsApp stub never reports a fake success", async () => {
    const result = await whatsappCommunicationAdapter.send({
      recipient: "+966500000000",
      templateKey: "request-received-whatsapp-ar",
      variables: {},
      idempotencyKey: "request:1:received:whatsapp",
    });
    expect(result.status).toBe("provider_not_configured");
  });
});

describe("communication center Phase 2A", () => {
  test("operational target is available to assigned employee", () => {
    expect(canSendToRequest(target, "user-1", false)).toBe(true);
    expect(canSendToRequest(target, "user-2", false)).toBe(false);
  });

  test("non-operational target is rejected", () => {
    expect(canSendToRequest({ ...target, status: "new" }, "user-1", true)).toBe(false);
    expect(canSendToRequest({ ...target, assigned_to: null }, "user-1", true)).toBe(false);
  });

  test("trusted recipient validation rejects arbitrary invalid addresses", () => {
    expect(isValidEmail(target.email)).toBe(true);
    expect(isValidEmail("not-an-email")).toBe(false);
  });

  test("Arabic business template resolves from trusted request data", () => {
    const draft = resolveManualEmailDraft(target, "request-received-email-ar");
    expect(draft.subject).toContain("AMA");
    expect(draft.body).toContain("عميل تجريبي");
    expect(draft.body).toContain(target.id);
  });

  test("idempotency is stable per attempt and unique across attempts", () => {
    const first = buildManualEmailIdempotencyKey("u", target.id, "a1");
    expect(buildManualEmailIdempotencyKey("u", target.id, "a1")).toBe(first);
    expect(buildManualEmailIdempotencyKey("u", target.id, "a2")).not.toBe(first);
  });

  test("missing migration errors are classified safely", () => {
    expect(isCommunicationTableMissing({ code: "42P01" })).toBe(true);
    expect(isCommunicationTableMissing({ code: "PGRST205" })).toBe(true);
    expect(isCommunicationTableMissing({ code: "42501" })).toBe(false);
  });
});

describe("communication center Phase 2B request automation", () => {
  test("request automation template mappings are explicit", () => {
    expect(templateKeyForRequestEvent("request_received")).toBe("request-received-email-ar");
    expect(templateKeyForRequestEvent("request_approved")).toBe("request-approved-email-ar");
    expect(templateKeyForRequestEvent("request_assigned")).toBe("request-assigned-email-ar");
    expect(templateKeyForRequestEvent("request_status_changed")).toBe(
      "request-status-changed-email-ar",
    );
    expect(templateKeyForRequestEvent("request_completed")).toBe("request-completed-email-ar");
  });

  test("automatic idempotency is deterministic and scoped to lifecycle qualifier", () => {
    const approved = automaticRequestIdempotencyKey("request_approved", target.id);
    expect(automaticRequestIdempotencyKey("request_approved", target.id)).toBe(approved);
    expect(automaticRequestIdempotencyKey("request_assigned", target.id, "user-1")).not.toBe(
      approved,
    );
  });

  test("completed uses dedicated event instead of generic status event", () => {
    expect(lifecycleEventForStatus("completed")).toBe("request_completed");
    expect(lifecycleEventForStatus("contacted")).toBe("request_status_changed");
    expect(lifecycleEventForStatus("following_up")).toBe("request_status_changed");
    expect(lifecycleEventForStatus("assigned")).toBeNull();
  });

  test("assignment qualifier changes when assignee changes", () => {
    expect(qualifierForRequestEvent("request_assigned", target)).toBe("user-1");
    expect(qualifierForRequestEvent("request_assigned", { ...target, assigned_to: "user-2" })).toBe(
      "user-2",
    );
  });
});


describe("communication center Phase 3 WhatsApp", () => {
  test("normalizes trusted phone recipients without accepting invalid numbers", () => {
    expect(normalizeWhatsAppRecipient("+966 50 000 0000")).toBe("966500000000");
    expect(normalizeWhatsAppRecipient("123")).toBeNull();
  });

  test("maps only supported WhatsApp delivery states", () => {
    expect(webhookStatusToDeliveryStatus("sent")).toBe("sent");
    expect(webhookStatusToDeliveryStatus("delivered")).toBe("delivered");
    expect(webhookStatusToDeliveryStatus("read")).toBe("read");
    expect(webhookStatusToDeliveryStatus("failed")).toBe("failed");
    expect(webhookStatusToDeliveryStatus("unknown")).toBeNull();
  });

  test("recognizes explicit WhatsApp opt-out keywords", () => {
    expect(isWhatsAppOptOutText("STOP")).toBe(true);
    expect(isWhatsAppOptOutText("إلغاء")).toBe(true);
    expect(isWhatsAppOptOutText("مرحبا")).toBe(false);
  });
});
