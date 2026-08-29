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
import { BUSINESS_COMMUNICATION_TEMPLATES } from "./templates";
import { whatsappCommunicationAdapter } from "./whatsapp-adapter";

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
