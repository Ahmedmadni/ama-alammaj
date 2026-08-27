import * as React from "react";

import { Text } from "@react-email/components";

import { EmailLayout, codeBox, h1, muted, text } from "./brand";

interface ReauthenticationEmailProps {
  token: string;
}

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <EmailLayout preview="رمز التحقق الخاص بك">
    <Text style={h1}>رمز التحقق</Text>
    <Text style={text}>استخدم الرمز التالي لإتمام عملية التحقق:</Text>
    <Text style={codeBox}>{token}</Text>
    <Text style={muted}>لا تشارك هذا الرمز مع أي شخص. صلاحيته محدودة.</Text>
  </EmailLayout>
);

export default ReauthenticationEmail;
