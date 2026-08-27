import * as React from "react";

import { Button, Link, Text } from "@react-email/components";

import { EmailLayout, button, h1, link, muted, text } from "./brand";

interface InviteEmailProps {
  siteName: string;
  siteUrl: string;
  confirmationUrl: string;
}

export const InviteEmail = ({ siteName, siteUrl, confirmationUrl }: InviteEmailProps) => (
  <EmailLayout preview={`دعوة للانضمام إلى ${siteName}`}>
    <Text style={h1}>لقد تمت دعوتك</Text>
    <Text style={text}>
      تمت دعوتك للانضمام إلى{" "}
      <Link href={siteUrl} style={link}>
        <strong>{siteName}</strong>
      </Link>
      . اضغط على الزر أدناه لقبول الدعوة وإنشاء حسابك:
    </Text>
    <Button style={button} href={confirmationUrl}>
      قبول الدعوة
    </Button>
    <Text style={muted}>إذا لم تكن تتوقع هذه الدعوة، يمكنك تجاهل الرسالة.</Text>
  </EmailLayout>
);

export default InviteEmail;
