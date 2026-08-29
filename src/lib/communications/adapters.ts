import type { CommunicationChannel } from "./events";

export type CommunicationDeliveryStatus =
  | "sent"
  | "suppressed"
  | "failed"
  | "provider_not_configured";

export interface CommunicationSendInput {
  recipient: string;
  templateKey: string;
  variables: Record<string, string>;
  idempotencyKey: string;
  metadata?: Record<string, string>;
}

export interface CommunicationSendResult {
  status: CommunicationDeliveryStatus;
  provider: string;
  providerMessageId?: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface CommunicationChannelAdapter {
  channel: CommunicationChannel;
  send(input: CommunicationSendInput): Promise<CommunicationSendResult>;
}
