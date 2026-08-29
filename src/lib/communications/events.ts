export type CommunicationChannel = "email" | "whatsapp";

export type CommunicationEventKey =
  | "account_created"
  | "request_received"
  | "request_approved"
  | "request_assigned"
  | "request_status_changed"
  | "request_completed";

export interface CommunicationEventDefinition {
  key: CommunicationEventKey;
  labelAr: string;
  labelEn: string;
  description: string;
  transactional: boolean;
  defaultChannels: readonly CommunicationChannel[];
  requiredVariables: readonly string[];
}

export const COMMUNICATION_EVENTS: readonly CommunicationEventDefinition[] = [
  {
    key: "account_created",
    labelAr: "إنشاء الحساب",
    labelEn: "Account created",
    description: "رسالة تطبيقية بعد إنشاء الحساب بنجاح، منفصلة عن رسائل مصادقة Supabase.",
    transactional: true,
    defaultChannels: ["email"],
    requiredVariables: ["customer_name"],
  },
  {
    key: "request_received",
    labelAr: "استلام الطلب",
    labelEn: "Request received",
    description: "تأكيد استلام طلب الخدمة بعد الإرسال.",
    transactional: true,
    defaultChannels: ["email"],
    requiredVariables: ["customer_name", "request_id", "service_name"],
  },
  {
    key: "request_approved",
    labelAr: "اعتماد الطلب",
    labelEn: "Request approved",
    description: "إشعار العميل بأن الطلب تمت مراجعته واعتماده.",
    transactional: true,
    defaultChannels: ["email"],
    requiredVariables: ["customer_name", "request_id"],
  },
  {
    key: "request_assigned",
    labelAr: "إسناد الطلب",
    labelEn: "Request assigned",
    description: "إشعار تشغيلي بعد إسناد الطلب إلى موظف مسؤول.",
    transactional: true,
    defaultChannels: ["email"],
    requiredVariables: ["customer_name", "request_id", "assignee_name"],
  },
  {
    key: "request_status_changed",
    labelAr: "تحديث حالة الطلب",
    labelEn: "Request status changed",
    description: "إشعار اختياري عند انتقال الطلب إلى حالة تشغيلية جديدة.",
    transactional: true,
    defaultChannels: ["email"],
    requiredVariables: ["customer_name", "request_id", "status_label"],
  },
  {
    key: "request_completed",
    labelAr: "اكتمال الطلب",
    labelEn: "Request completed",
    description: "إشعار إغلاق دورة الطلب بعد اكتمال الخدمة.",
    transactional: true,
    defaultChannels: ["email"],
    requiredVariables: ["customer_name", "request_id"],
  },
] as const;

export const communicationEventByKey = (key: CommunicationEventKey) =>
  COMMUNICATION_EVENTS.find((event) => event.key === key);
