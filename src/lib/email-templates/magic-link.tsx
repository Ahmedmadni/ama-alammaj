import * as React from "react";

import { Button, Text } from "@react-email/components";

import { EmailLayout, button, h1, muted, text } from "./brand";

interface MagicLinkEmailProps {
  siteName: string;
  confirmationUrl: string;
}

export const MagicLinkEmail = ({ siteName, confirmationUrl }: MagicLinkEmailProps) => (
  <EmailLayout preview={`رابط الدخول إلى ${siteName}`}>
    <Text style={h1}>رابط تسجيل الدخول</Text>
    <Text style={text}>
      استخدم الزر أدناه لتسجيل الدخول إلى <strong>{siteName}</strong>. الرابط صالح لفترة محدودة
      ولمرة واحدة فقط.
    </Text>
    <Button style={button} href={confirmationUrl}>
      تسجيل الدخول
    </Button>
    <Text style={muted}>إذا لم تطلب هذا الرابط، تجاهل هذه الرسالة.</Text>
  </EmailLayout>
);

export default MagicLinkEmail;
