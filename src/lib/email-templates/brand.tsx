import * as React from "react";

import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export const brand = {
  navy: "#0B1B3A",
  blue: "#0000BB",
  slate: "#55607A",
  light: "#F4F6FB",
  border: "#E3E8F2",
  logo: "https://amaalammaj.com/brand/ama-lockup-on-light.png",
  site: "https://amaalammaj.com",
  email: "info@amaalammaj.com",
};

const main = {
  backgroundColor: "#ffffff",
  fontFamily: "'Cairo', 'Tajawal', Arial, sans-serif",
  margin: "0",
  padding: "24px 0",
};

const container = {
  maxWidth: "560px",
  margin: "0 auto",
  padding: "0",
  border: `1px solid ${brand.border}`,
  borderRadius: "14px",
  overflow: "hidden" as const,
};

const header = {
  backgroundColor: brand.light,
  padding: "22px 28px",
  textAlign: "center" as const,
};

const content = { padding: "28px", textAlign: "right" as const };

export const h1 = {
  fontSize: "22px",
  fontWeight: 700 as const,
  color: brand.navy,
  margin: "0 0 16px",
};

export const text = {
  fontSize: "15px",
  color: brand.slate,
  lineHeight: "1.9",
  margin: "0 0 18px",
};

export const link = { color: brand.blue, textDecoration: "underline" };

export const button = {
  backgroundColor: brand.blue,
  color: "#ffffff",
  fontSize: "15px",
  fontWeight: 700 as const,
  borderRadius: "10px",
  padding: "13px 26px",
  textDecoration: "none",
  display: "inline-block",
};

export const muted = {
  fontSize: "12px",
  color: "#8A93A6",
  lineHeight: "1.8",
  margin: "18px 0 0",
};

export const codeBox = {
  backgroundColor: brand.light,
  border: `1px solid ${brand.border}`,
  borderRadius: "10px",
  padding: "16px",
  fontSize: "26px",
  fontWeight: 700 as const,
  letterSpacing: "6px",
  color: brand.navy,
  textAlign: "center" as const,
  margin: "0 0 18px",
};

export const EmailLayout = ({
  preview,
  children,
}: {
  preview: string;
  children: React.ReactNode;
}) => (
  <Html lang="ar" dir="rtl">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Link href={brand.site}>
            <Img
              src={brand.logo}
              alt="AMA Business Solutions"
              width="170"
              style={{ margin: "0 auto" }}
            />
          </Link>
        </Section>
        <Section style={content}>
          {children}
          <Hr style={{ borderColor: brand.border, margin: "28px 0 14px" }} />
          <Text style={muted}>
            AMA Business Solutions —{" "}
            <Link href={brand.site} style={link}>
              amaalammaj.com
            </Link>{" "}
            •{" "}
            <Link href={`mailto:${brand.email}`} style={link}>
              {brand.email}
            </Link>
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);
