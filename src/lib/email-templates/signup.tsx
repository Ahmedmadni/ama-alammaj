import * as React from 'react'

import { Button, Link, Text } from '@react-email/components'

import { EmailLayout, button, h1, link, muted, text } from './brand'

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

export const SignupEmail = ({
  siteName,
  siteUrl,
  recipient,
  confirmationUrl,
}: SignupEmailProps) => (
  <EmailLayout preview={`تأكيد بريدك الإلكتروني في ${siteName}`}>
    <Text style={h1}>تأكيد البريد الإلكتروني</Text>
    <Text style={text}>
      شكرًا لتسجيلك في{' '}
      <Link href={siteUrl} style={link}>
        <strong>{siteName}</strong>
      </Link>
      . يرجى تأكيد بريدك الإلكتروني ({recipient}) عبر الزر التالي:
    </Text>
    <Button style={button} href={confirmationUrl}>
      تأكيد البريد
    </Button>
    <Text style={muted}>
      إذا لم تقم بإنشاء حساب، يمكنك تجاهل هذه الرسالة بأمان.
    </Text>
  </EmailLayout>
)

export default SignupEmail
