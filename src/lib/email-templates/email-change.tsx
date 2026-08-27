import * as React from 'react'

import { Button, Text } from '@react-email/components'

import { EmailLayout, button, h1, muted, text } from './brand'

interface EmailChangeEmailProps {
  siteName: string
  oldEmail: string
  email: string
  newEmail: string
  confirmationUrl: string
}

export const EmailChangeEmail = ({
  siteName,
  oldEmail,
  email,
  newEmail,
  confirmationUrl,
}: EmailChangeEmailProps) => (
  <EmailLayout preview={`تأكيد تغيير البريد الإلكتروني في ${siteName}`}>
    <Text style={h1}>تأكيد البريد الجديد</Text>
    <Text style={text}>
      تم طلب تغيير البريد الإلكتروني لحسابك في <strong>{siteName}</strong> من{' '}
      <strong>{oldEmail || email}</strong> إلى <strong>{newEmail}</strong>.
    </Text>
    <Button style={button} href={confirmationUrl}>
      تأكيد التغيير
    </Button>
    <Text style={muted}>
      إذا لم تطلب هذا التغيير، تواصل معنا فورًا على info@amaalammaj.com.
    </Text>
  </EmailLayout>
)

export default EmailChangeEmail
