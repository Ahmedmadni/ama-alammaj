import type { CommunicationChannelAdapter } from "./adapters";

export const whatsappCommunicationAdapter: CommunicationChannelAdapter = {
  channel: "whatsapp",
  async send() {
    return {
      status: "provider_not_configured",
      provider: "whatsapp-unconfigured",
      errorCode: "provider_not_configured",
      errorMessage: "WhatsApp provider is not configured in Phase 1.",
    };
  },
};
