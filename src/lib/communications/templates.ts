import type { CommunicationChannel, CommunicationEventKey } from "./events";

export type CommunicationLanguage = "ar" | "en";

export interface BusinessCommunicationTemplate {
  key: string;
  eventKey: CommunicationEventKey;
  channel: CommunicationChannel;
  language: CommunicationLanguage;
  subject?: string;
  body: string;
  requiredVariables: readonly string[];
  enabled: boolean;
}

export const BUSINESS_COMMUNICATION_TEMPLATES: readonly BusinessCommunicationTemplate[] = [
  {
    key: "request-received-email-ar",
    eventKey: "request_received",
    channel: "email",
    language: "ar",
    subject: "تم استلام طلبك لدى AMA",
    body: "مرحبًا {{customer_name}}، تم استلام طلبك رقم {{request_id}} بخصوص {{service_name}} وسنراجعه قريبًا.",
    requiredVariables: ["customer_name", "request_id", "service_name"],
    enabled: true,
  },
  {
    key: "request-approved-email-ar",
    eventKey: "request_approved",
    channel: "email",
    language: "ar",
    subject: "تم اعتماد طلبك لدى AMA",
    body: "مرحبًا {{customer_name}}، تم اعتماد طلبك رقم {{request_id}} وسيتم إسناده إلى الموظف المسؤول.",
    requiredVariables: ["customer_name", "request_id"],
    enabled: true,
  },
  {
    key: "request-assigned-email-ar",
    eventKey: "request_assigned",
    channel: "email",
    language: "ar",
    subject: "تم إسناد طلبك لدى AMA",
    body: "مرحبًا {{customer_name}}، تم إسناد طلبك رقم {{request_id}} إلى {{assignee_name}} لمتابعته.",
    requiredVariables: ["customer_name", "request_id", "assignee_name"],
    enabled: true,
  },
  {
    key: "request-status-changed-email-ar",
    eventKey: "request_status_changed",
    channel: "email",
    language: "ar",
    subject: "تحديث جديد على طلبك لدى AMA",
    body: "مرحبًا {{customer_name}}، تم تحديث حالة طلبك رقم {{request_id}} إلى: {{status_label}}.",
    requiredVariables: ["customer_name", "request_id", "status_label"],
    enabled: true,
  },
  {
    key: "request-completed-email-ar",
    eventKey: "request_completed",
    channel: "email",
    language: "ar",
    subject: "اكتمل طلبك لدى AMA",
    body: "مرحبًا {{customer_name}}، تم إكمال طلبك رقم {{request_id}}. نشكرك على ثقتك بـ AMA.",
    requiredVariables: ["customer_name", "request_id"],
    enabled: true,
  },
] as const;

export const businessTemplateByKey = (key: string) =>
  BUSINESS_COMMUNICATION_TEMPLATES.find((template) => template.key === key);
