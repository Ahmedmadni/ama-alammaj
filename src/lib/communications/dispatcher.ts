import type {
  CommunicationChannelAdapter,
  CommunicationSendInput,
  CommunicationSendResult,
} from "./adapters";
import type { CommunicationChannel, CommunicationEventKey } from "./events";
import { communicationEventByKey } from "./events";

export interface DispatchCommunicationInput extends CommunicationSendInput {
  eventKey: CommunicationEventKey;
  channel: CommunicationChannel;
}

export async function dispatchCommunication(
  input: DispatchCommunicationInput,
  adapters: Partial<Record<CommunicationChannel, CommunicationChannelAdapter>>,
): Promise<CommunicationSendResult> {
  const event = communicationEventByKey(input.eventKey);
  if (!event) {
    return {
      status: "failed",
      provider: "dispatcher",
      errorCode: "unknown_event",
      errorMessage: `Unknown communication event '${input.eventKey}'.`,
    };
  }

  if (!input.idempotencyKey.trim()) {
    return {
      status: "failed",
      provider: "dispatcher",
      errorCode: "missing_idempotency_key",
      errorMessage: "Automatic communication requires an idempotency key.",
    };
  }

  const adapter = adapters[input.channel];
  if (!adapter) {
    return {
      status: "provider_not_configured",
      provider: `${input.channel}-unconfigured`,
      errorCode: "provider_not_configured",
      errorMessage: `No adapter is configured for ${input.channel}.`,
    };
  }

  return adapter.send(input);
}
