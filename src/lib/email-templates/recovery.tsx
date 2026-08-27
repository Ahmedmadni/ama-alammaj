import * as React from 'react'

import { Button, Text } from '@react-email/components'

import { EmailLayout, button, h1, muted, text } from './brand'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({
  siteName,
  confirmationUrl,
}: RecoveryEmailProps) => (
  <EmailLayout preview={`إعادة تعيين كلمة المرور في ${siteName}`}>
    <Text style={h1}>إعادة تعيين كلمة المرور</Text>
    <Text style={text}>
      تلقينا طلبًا لإعادة تعيين كلمة المرور الخاصة بحسابك في{' '}
      <strong>{siteName}</strong>. اضغط الزر أدناه لتعيين كلمة مرور جديدة:
    </Text>
    <Button style={button} href={confirmationUrl}>
      تعيين كلمة مرور جديدة
    </Button>
    <Text style={muted}>
      إذا لم تطلب ذلك، تجاهل هذه الرسالة وستبقى كلمة المرور الحالية كما هي.
    </Text>
  </EmailLayout>
)

export default RecoveryEmail
