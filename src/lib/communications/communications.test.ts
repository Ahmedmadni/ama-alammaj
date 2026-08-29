import { describe, expect, test } from "bun:test";
import { COMMUNICATION_EVENTS } from "./events";
import { dispatchCommunication } from "./dispatcher";
import { BUSINESS_COMMUNICATION_TEMPLATES } from "./templates";
import { whatsappCommunicationAdapter } from "./whatsapp-adapter";

const fakeEmailAdapter = {
  channel: "email" as const,
  async send() {
    return { status: "sent" as const, provider: "test-email" };
  },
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
