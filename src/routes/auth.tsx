import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, Phone } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Logo } from "@/components/masar/navigation";
import { fetchMyPermissions, PERMISSIONS } from "@/lib/permissions";
import { normalizePhone, resolvePostAuthDestination, sanitizeNext } from "@/lib/auth-redirect";
import {
  fetchMyCustomerProfile,
  isProfileComplete,
  saveMyCustomerProfile,
  type SaveProfileFailureReason,
} from "@/lib/customer-profile";
import { useLanguage } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * علامتا Google وMicrosoft التجاريتان بألوانهما الرسمية — لا يجوز تحويل علامة
 * Google إلى الأزرق الكحلي أو تبسيط مربعات Microsoft الأربعة. أيقونتان مضمّنتان
 * فقط (SVG صغير) بدل حزمة أيقونات كاملة لعلامتين تجاريتين اثنتين فقط.
 */
function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z"
      />
      <path
        fill="#34A853"
        d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.11-7.45 2.11-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z"
      />
      <path
        fill="#FBBC05"
        d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24s.85 6.91 2.34 9.88l7.35-5.7z"
      />
      <path
        fill="#EA4335"
        d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z"
      />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 23 23" className="h-5 w-5 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="12" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="12" width="10" height="10" fill="#00A4EF" />
      <rect x="12" y="12" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}

const title = "تسجيل الدخول | AMA BUSINESS SOLUTIONS";
const description = "سجّل الدخول إلى حسابك في AMA BUSINESS SOLUTIONS أو أنشئ حسابًا جديدًا.";

type Mode = "signin" | "forgot" | "reset" | "confirmed";

type AuthSearch = {
  next?: string;
  mode?: Mode;
  error?: string;
};

const MODES: Mode[] = ["signin", "forgot", "reset", "confirmed"];

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): AuthSearch => {
    const out: AuthSearch = {};
    // إعادة التوجيه لا تُقبل إلا لمسار داخلي — الحماية في sanitizeNext.
    const next = sanitizeNext(s["next"]);
    if (next) out.next = next;
    const mode = s["mode"];
    if (typeof mode === "string" && (MODES as string[]).includes(mode)) out.mode = mode as Mode;
    // مزوّد المصادقة قد يعيد التوجيه بوصف خطأ؛ نقبله كإشارة فقط ولا نعرضه كما هو.
    const err = s["error"] ?? s["error_code"];
    if (typeof err === "string" && err) out.error = err.slice(0, 64);
    return out;
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

/* ------------------------------------------------------------------ */
/* رسائل الخطأ — لا يُعرض نص الخادم الخام للمستخدم أبدًا.               */
/* ------------------------------------------------------------------ */

function friendlyError(raw: string | undefined, fallback: string, isEn: boolean): string {
  const m = (raw ?? "").toLowerCase();
  if (!m) return fallback;
  if (m.includes("invalid login credentials") || m.includes("invalid_credentials"))
    return isEn ? "Incorrect email or password." : "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (m.includes("email not confirmed") || m.includes("email_not_confirmed"))
    return isEn
      ? "Your email hasn't been confirmed yet. Open the confirmation message we sent you."
      : "لم يتم تأكيد بريدك الإلكتروني بعد. افتح رسالة التأكيد المرسلة إليك.";
  if (m.includes("user already registered") || m.includes("already registered"))
    return isEn
      ? "This email is already registered. Try signing in or resetting your password."
      : "هذا البريد مسجّل لدينا. جرّب تسجيل الدخول أو استعادة كلمة المرور.";
  if (
    m.includes("password should be") ||
    m.includes("weak password") ||
    m.includes("weak_password")
  )
    return isEn
      ? "The password is too short or weak. Choose a longer, stronger one."
      : "كلمة المرور قصيرة أو ضعيفة. اختر كلمة أطول وأقوى.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("over_request_rate"))
    return isEn
      ? "You've exceeded the allowed number of attempts. Wait a bit and try again."
      : "تجاوزت عدد المحاولات المسموح بها. انتظر قليلًا ثم أعد المحاولة.";
  if (m.includes("token has expired") || m.includes("expired") || m.includes("otp_expired"))
    return isEn
      ? "The code has expired. Request a new one."
      : "انتهت صلاحية الرمز. اطلب رمزًا جديدًا.";
  if (m.includes("invalid token") || m.includes("token is invalid") || m.includes("invalid otp"))
    return isEn
      ? "The code you entered is incorrect. Check it and try again."
      : "الرمز الذي أدخلته غير صحيح. تأكد منه وأعد المحاولة.";
  if (
    m.includes("signups not allowed") ||
    m.includes("user not found") ||
    m.includes("otp not found") ||
    (m.includes("phone") && m.includes("not found"))
  )
    return isEn
      ? 'No account found with this number. Use "Create account" instead.'
      : "لا يوجد حساب بهذا الرقم. استخدم «إنشاء حساب» بدلًا من ذلك.";
  if (m.includes("invalid phone") || m.includes("phone"))
    return isEn
      ? "Invalid phone number. Check the number and country code."
      : "رقم الجوال غير صالح. تأكد من الرقم ورمز الدولة.";
  if (m.includes("same password") || m.includes("should be different"))
    return isEn
      ? "The new password must differ from the current one."
      : "كلمة المرور الجديدة يجب أن تختلف عن الحالية.";
  if (m.includes("network") || m.includes("fetch"))
    return isEn
      ? "Couldn't reach the server. Check your connection and try again."
      : "تعذّر الاتصال بالخادم. تحقق من اتصالك وأعد المحاولة.";
  return fallback;
}

/* ------------------------------------------------------------------ */
/* عناصر واجهة مشتركة                                                   */
/* ------------------------------------------------------------------ */

const fieldClass =
  "w-full rounded-xl border border-hairline bg-background px-4 py-3 text-sm text-navy outline-none transition-colors focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/40";

const primaryBtn =
  "inline-flex w-full min-h-12 items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

const ghostBtn =
  "inline-flex w-full min-h-12 items-center justify-center gap-2 rounded-full border border-hairline bg-background px-6 py-3 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

// أزرار نصية مستقلة (ليست ضمن جملة): تُمنح ارتفاعًا يتجاوز الحد الأدنى
// لمساحة اللمس في WCAG 2.5.8، بخلاف الروابط داخل نص متصل المستثناة منه.
const linkBtn =
  "inline-flex min-h-9 items-center rounded py-1.5 text-sm font-semibold text-primary underline underline-offset-4 transition-colors hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-navy">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

/** حقل كلمة مرور مع زر إظهار/إخفاء يمكن الوصول إليه بلوحة المفاتيح. */
function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
  isEn,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: "current-password" | "new-password";
  hint?: string;
  isEn: boolean;
}) {
  const [shown, setShown] = useState(false);
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          required
          minLength={8}
          dir="ltr"
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={cn(fieldClass, "pe-24")}
        />
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-pressed={shown}
          className="absolute inset-y-0 end-0 flex items-center rounded-e-xl px-3 text-xs font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {shown ? (isEn ? "Hide" : "إخفاء") : isEn ? "Show" : "إظهار"}
        </button>
      </div>
    </Field>
  );
}

/** رسالة حالة — تعتمد على أيقونة ونص لا على اللون وحده. */
function Notice({
  kind,
  children,
}: {
  kind: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const mark = kind === "error" ? "!" : kind === "success" ? "✓" : "i";
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
        kind === "error" && "border-destructive/40 bg-destructive/5 text-destructive",
        kind === "success" && "border-growth/40 bg-growth/5 text-growth",
        kind === "info" && "border-hairline bg-mist text-navy",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold",
          kind === "error" && "bg-destructive text-primary-foreground",
          kind === "success" && "bg-growth text-primary-foreground",
          kind === "info" && "bg-navy text-primary-foreground",
        )}
      >
        {mark}
      </span>
      <span>{children}</span>
    </div>
  );
}

function Divider({ isEn }: { isEn: boolean }) {
  return (
    <div className="my-5 flex items-center gap-3" aria-hidden>
      <span className="h-px flex-1 bg-hairline" />
      <span className="text-xs text-muted-foreground">{isEn ? "or" : "أو"}</span>
      <span className="h-px flex-1 bg-hairline" />
    </div>
  );
}

/* ------------------------------------------------------------------ */

const OTP_COOLDOWN_SECONDS = 60;

type AuthMode = "signin" | "signup";

/**
 * كتلة النموذج الكاملة (تبديل بريد/جوال + النموذج المناسب + OAuth) — تُستخدم
 * حرفيًا مرتين: في بطاقة تسجيل الدخول الرئيسية (mode="signin")، وداخل نافذة
 * إنشاء الحساب (mode="signup") — نفس المنطق، حالة مستقلة لكل استخدام (كل
 * تركيب لهذا المكوّن يملك useState الخاص به)، لا كودًا مكرَّرًا يدويًا ولا
 * حالة مشتركة قد تُسرّب بيانات جلسة توقيع الدخول إلى نافذة إنشاء الحساب أو
 * العكس.
 *
 * الجوال هو الطريقة الافتراضية في كلا السياقين. لتسجيل الدخول:
 * shouldCreateUser:false يمنع إنشاء حساب جديد ضمنيًا برقم غير معروف — رقم
 * غير مسجَّل يُعطي خطأً واضحًا يوجّه لإنشاء حساب بدل إنشائه صمتًا. لإنشاء
 * الحساب: shouldCreateUser:true صريح.
 */
function AuthMethodForms({
  mode,
  next,
  onAuthed,
}: {
  mode: AuthMode;
  next: string | undefined;
  onAuthed: () => void | Promise<void>;
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const isSignup = mode === "signup";

  const [method, setMethod] = useState<"email" | "phone">("phone");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const resetFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const busy = loading !== null;

  async function onEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    setLoading("signin");
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(null);
    if (err) {
      setError(
        friendlyError(
          err.message,
          isEn
            ? "Couldn't sign in. Check your details and try again."
            : "تعذّر تسجيل الدخول. تحقق من البيانات وأعد المحاولة.",
          isEn,
        ),
      );
      return;
    }
    await onAuthed();
  }

  async function onEmailSignUp(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    if (password !== confirmPassword) {
      setError(isEn ? "The passwords don't match." : "كلمتا المرور غير متطابقتين.");
      return;
    }
    setLoading("signup");
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth?mode=confirmed${
          next ? `&next=${encodeURIComponent(next)}` : ""
        }`,
      },
    });
    setLoading(null);
    if (err) {
      setError(
        friendlyError(
          err.message,
          isEn ? "Couldn't create the account. Try again." : "تعذّر إنشاء الحساب. حاول مرة أخرى.",
          isEn,
        ),
      );
      return;
    }
    if (data.session) {
      await onAuthed();
      return;
    }
    setSuccess(
      isEn
        ? "Account created. We sent you a message to confirm your email."
        : "تم إنشاء الحساب. أرسلنا رسالة لتأكيد بريدك الإلكتروني.",
    );
    setPassword("");
    setConfirmPassword("");
  }

  async function onSendOtp(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    const e164 = normalizePhone(phone);
    if (!e164) {
      setError(
        isEn
          ? "Invalid phone number. Use the format 05xxxxxxxx or +9665xxxxxxxx."
          : "رقم الجوال غير صالح. اكتبه بصيغة 05xxxxxxxx أو ‎+9665xxxxxxxx.",
      );
      return;
    }
    setLoading("otp-send");
    const { error: err } = await supabase.auth.signInWithOtp({
      phone: e164,
      options: { shouldCreateUser: isSignup },
    });
    setLoading(null);
    if (err) {
      setError(
        friendlyError(
          err.message,
          isEn
            ? "Couldn't send the verification code. Try again."
            : "تعذّر إرسال رمز التحقق. حاول مرة أخرى.",
          isEn,
        ),
      );
      return;
    }
    setOtpSent(true);
    setCooldown(OTP_COOLDOWN_SECONDS);
    setSuccess(isEn ? `We sent a verification code to ${e164}.` : `أرسلنا رمز تحقق إلى ${e164}.`);
  }

  async function onVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    const e164 = normalizePhone(phone);
    if (!e164) {
      setError(isEn ? "Invalid phone number." : "رقم الجوال غير صالح.");
      return;
    }
    setLoading("otp-verify");
    const { error: err } = await supabase.auth.verifyOtp({
      phone: e164,
      token: otp.trim(),
      type: "sms",
    });
    setLoading(null);
    if (err) {
      setError(
        friendlyError(
          err.message,
          isEn ? "The code is incorrect or has expired." : "الرمز غير صحيح أو انتهت صلاحيته.",
          isEn,
        ),
      );
      return;
    }
    await onAuthed();
  }

  async function onOAuth(provider: "google" | "microsoft") {
    resetFeedback();
    setLoading(`oauth-${provider}`);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth${
        next ? `?next=${encodeURIComponent(next)}` : ""
      }`,
    });
    if (result.redirected) return;
    setLoading(null);
    if (result.error) {
      setError(
        provider === "google"
          ? isEn
            ? "Couldn't continue with Google. Try again."
            : "تعذّر المتابعة عبر Google. حاول مرة أخرى."
          : isEn
            ? "Couldn't continue with Microsoft. Try again."
            : "تعذّر المتابعة عبر Microsoft. حاول مرة أخرى.",
      );
      return;
    }
    await onAuthed();
  }

  return (
    <div>
      {/* تبديل بين البريد والجوال — الجوال افتراضيًا */}
      <div
        className="flex gap-2"
        role="group"
        aria-label={isEn ? "Authentication method" : "طريقة المصادقة"}
      >
        {(["phone", "email"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={method === m}
            onClick={() => {
              resetFeedback();
              setMethod(m);
              setOtpSent(false);
              setOtp("");
            }}
            className={cn(
              "flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              method === m
                ? "border-primary bg-sky text-primary"
                : "border-hairline text-muted-foreground hover:border-primary hover:text-primary",
            )}
          >
            {m === "email" ? (
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {m === "email"
              ? isEn
                ? "Email"
                : "البريد الإلكتروني"
              : isEn
                ? "Phone number"
                : "رقم الجوال"}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-5 space-y-3 empty:mt-0">
        {error && <Notice kind="error">{error}</Notice>}
        {success && <Notice kind="success">{success}</Notice>}
      </div>

      {method === "email" ? (
        <form onSubmit={isSignup ? onEmailSignUp : onEmailSignIn} className="mt-5 space-y-4">
          <Field id={`${mode}-email`} label={isEn ? "Email" : "البريد الإلكتروني"}>
            <input
              id={`${mode}-email`}
              type="email"
              required
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={fieldClass}
            />
          </Field>

          <PasswordField
            id={`${mode}-password`}
            label={isEn ? "Password" : "كلمة المرور"}
            value={password}
            onChange={setPassword}
            autoComplete={isSignup ? "new-password" : "current-password"}
            isEn={isEn}
            {...(isSignup ? { hint: isEn ? "At least 8 characters." : "٨ أحرف على الأقل." } : {})}
          />

          {isSignup && (
            <PasswordField
              id={`${mode}-confirm-password`}
              label={isEn ? "Confirm password" : "تأكيد كلمة المرور"}
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              isEn={isEn}
            />
          )}

          <button type="submit" disabled={busy} className={primaryBtn}>
            {loading === "signin" || loading === "signup"
              ? isEn
                ? "Processing…"
                : "جارٍ المعالجة…"
              : isSignup
                ? isEn
                  ? "Create account"
                  : "إنشاء الحساب"
                : isEn
                  ? "Sign in"
                  : "تسجيل الدخول"}
          </button>
        </form>
      ) : (
        <div className="mt-5 space-y-4">
          <form onSubmit={otpSent ? onVerifyOtp : onSendOtp} className="space-y-4">
            <Field
              id={`${mode}-phone`}
              label={isEn ? "Phone number" : "رقم الجوال"}
              hint={
                isEn ? "Example: 0501234567 or +966501234567" : "مثال: 0501234567 أو ‎+966501234567"
              }
            >
              <input
                id={`${mode}-phone`}
                type="tel"
                required
                dir="ltr"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+966 5X XXX XXXX"
                disabled={otpSent}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-describedby={`${mode}-phone-hint`}
                className={cn(fieldClass, otpSent && "opacity-70")}
              />
            </Field>

            {otpSent && (
              <Field
                id={`${mode}-otp`}
                label={isEn ? "Verification code" : "رمز التحقق"}
                hint={isEn ? "Enter the 6-digit code." : "أدخل الرمز المكوّن من ٦ أرقام."}
              >
                <input
                  id={`${mode}-otp`}
                  type="text"
                  required
                  dir="ltr"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={8}
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  aria-describedby={`${mode}-otp-hint`}
                  className={cn(fieldClass, "tracking-[0.4em]")}
                />
              </Field>
            )}

            <button type="submit" disabled={busy} className={primaryBtn}>
              {loading === "otp-send"
                ? isEn
                  ? "Sending…"
                  : "جارٍ الإرسال…"
                : loading === "otp-verify"
                  ? isEn
                    ? "Verifying…"
                    : "جارٍ التحقق…"
                  : otpSent
                    ? isEn
                      ? "Verify"
                      : "تحقق"
                    : isEn
                      ? "Send verification code"
                      : "إرسال رمز التحقق"}
            </button>
          </form>

          {otpSent && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={busy || cooldown > 0}
                onClick={(e) => void onSendOtp(e as unknown as React.FormEvent)}
                className={linkBtn + " disabled:cursor-not-allowed disabled:opacity-60"}
              >
                {cooldown > 0
                  ? isEn
                    ? `Resend code in ${cooldown}s`
                    : `إعادة إرسال الرمز خلال ${cooldown}s`
                  : isEn
                    ? "Resend code"
                    : "إعادة إرسال الرمز"}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetFeedback();
                  setOtpSent(false);
                  setOtp("");
                }}
                className={linkBtn}
              >
                {isEn ? "Edit number" : "تعديل الرقم"}
              </button>
            </div>
          )}
        </div>
      )}

      <Divider isEn={isEn} />

      <div className="space-y-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void onOAuth("google")}
          className={ghostBtn}
        >
          <GoogleIcon />
          {loading === "oauth-google"
            ? isEn
              ? "Redirecting…"
              : "جارٍ التحويل…"
            : isEn
              ? "Continue with Google"
              : "المتابعة باستخدام Google"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onOAuth("microsoft")}
          className={ghostBtn}
        >
          <MicrosoftIcon />
          {loading === "oauth-microsoft"
            ? isEn
              ? "Redirecting…"
              : "جارٍ التحويل…"
            : isEn
              ? "Continue with Microsoft"
              : "المتابعة باستخدام Microsoft"}
        </button>
      </div>

      {!isSignup && (
        <p className="mt-6 text-start">
          <button
            type="button"
            onClick={() => {
              window.location.assign(
                `/auth?mode=forgot${next ? `&next=${encodeURIComponent(next)}` : ""}`,
              );
            }}
            className={linkBtn}
          >
            {isEn ? "Forgot your password?" : "نسيت كلمة المرور؟"}
          </button>
        </p>
      )}

      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
        {isEn ? "By continuing you agree to the " : "بمتابعتك فإنك توافق على "}
        <Link to="/terms" className="font-semibold text-primary underline underline-offset-2">
          {isEn ? "Terms & Conditions" : "الشروط والأحكام"}
        </Link>{" "}
        {isEn ? "and " : "و"}
        <Link to="/privacy" className="font-semibold text-primary underline underline-offset-2">
          {isEn ? "Privacy Policy" : "سياسة الخصوصية"}
        </Link>
        .
      </p>
    </div>
  );
}

/**
 * نافذة إنشاء حساب — تفتح فوق شاشة تسجيل الدخول بدل الانتقال لصفحة منفصلة.
 * Radix Dialog يوفّر تلقائيًا: حبس التركيز، إغلاق بـEsc، عنصر إغلاق ظاهر،
 * ودلالات aria-labelledby عبر DialogTitle — لا حاجة لبناء أي من ذلك يدويًا.
 */
function CreateAccountDialog({
  open,
  onOpenChange,
  next,
  onAuthed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  next: string | undefined;
  onAuthed: () => void | Promise<void>;
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEn ? "Create account" : "إنشاء حساب"}</DialogTitle>
          <DialogDescription>
            {isEn
              ? "Create a new account to track your requests and access your services."
              : "أنشئ حسابًا جديدًا لمتابعة طلباتك والوصول إلى خدماتك."}
          </DialogDescription>
        </DialogHeader>
        <AuthMethodForms mode="signup" next={next} onAuthed={onAuthed} />
      </DialogContent>
    </Dialog>
  );
}

/** يحوّل فئة فشل الحفظ إلى رسالة آمنة ثنائية اللغة — لا نص خام من القاعدة أبدًا. */
function profileSaveErrorMessage(reason: SaveProfileFailureReason, isEn: boolean): string {
  if (reason === "unauthenticated")
    return isEn
      ? "Your session has expired. Sign in again."
      : "انتهت صلاحية جلستك. سجّل الدخول مرة أخرى.";
  if (reason === "network")
    return isEn
      ? "Couldn't reach the server. Check your connection and try again."
      : "تعذّر الاتصال بالخادم. تحقق من اتصالك وأعد المحاولة.";
  return isEn ? "Couldn't save your details. Try again." : "تعذّر حفظ بياناتك. حاول مرة أخرى.";
}

/**
 * نافذة إكمال الملف التعريفي — إلزامية، لا زر إغلاق ولا إغلاق بـEsc أو
 * النقر خارجها، ولا تجاوز إلى الوجهة بعد المصادقة دون حفظ: يجب حفظ الاسم
 * ورقم الجوال قبل المتابعة. البديل الوحيد هو "إلغاء وتسجيل الخروج" —
 * تسجيل خروج فعلي وعودة لشاشة الدخول العادية، لا تجاوز صامت. تُبنى مباشرة
 * من DialogPrimitive (لا من ui/dialog.tsx المشترك) لأن ذاك المكوّن يضيف
 * دومًا زر إغلاق ظاهرًا، وهنا يجب ألا يظهر أي بديل للمتابعة سوى الحفظ أو
 * الإلغاء الصريح.
 */
function ProfileCompletionDialog({
  onSaved,
  onCancel,
}: {
  onSaved: () => void | Promise<void>;
  onCancel: () => void | Promise<void>;
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // تعبئة مسبقة لرقم جوال المستخدم المصادَق (مثلًا من تسجيل الدخول بالجوال)
  // إن توفّر — يبقى الحقل قابلًا للتعديل، ليست قيمة إلزامية نهائية.
  useEffect(() => {
    let cancelled = false;
    void supabase.auth.getUser().then(({ data }) => {
      const authPhone = data.user?.phone;
      if (!cancelled && authPhone) {
        setPhone((p) => p || (authPhone.startsWith("+") ? authPhone : `+${authPhone}`));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      setError(isEn ? "Name and phone number are required." : "الاسم ورقم الجوال مطلوبان.");
      return;
    }
    setSaving(true);
    setError(null);
    const result = await saveMyCustomerProfile({
      fullName,
      phone,
      company: company || null,
    });
    setSaving(false);
    if (!result.ok) {
      setError(profileSaveErrorMessage(result.reason, isEn));
      return;
    }
    await onSaved();
  };

  const onCancelClick = async () => {
    setCancelling(true);
    await onCancel();
    setCancelling(false);
  };

  const busy = saving || cancelling;

  return (
    <DialogPrimitive.Root open modal>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/80" />
        <DialogPrimitive.Content
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          aria-labelledby="profile-completion-title"
          aria-describedby="profile-completion-description"
          className="fixed left-[50%] top-[50%] z-50 w-full max-w-md translate-x-[-50%] translate-y-[-50%] rounded-2xl border border-hairline bg-background p-6 shadow-lift sm:rounded-3xl sm:p-8"
        >
          <DialogPrimitive.Title
            id="profile-completion-title"
            className="font-display text-xl font-semibold text-navy"
          >
            {isEn ? "Complete your profile" : "أكمل ملفك التعريفي"}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description
            id="profile-completion-description"
            className="mt-2 text-sm leading-relaxed text-muted-foreground"
          >
            {isEn
              ? "We need a few details to identify and contact you before you continue."
              : "نحتاج بعض البيانات لتعريفك والتواصل معك قبل المتابعة."}
          </DialogPrimitive.Description>

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            {error && <Notice kind="error">{error}</Notice>}
            <Field id="profile-full-name" label={isEn ? "Full name *" : "الاسم الكامل *"}>
              <input
                id="profile-full-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={fieldClass}
              />
            </Field>
            <Field id="profile-phone" label={isEn ? "Phone number *" : "رقم الجوال *"}>
              <input
                id="profile-phone"
                required
                dir="ltr"
                inputMode="tel"
                placeholder="+966 5X XXX XXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={fieldClass}
              />
            </Field>
            <Field id="profile-company" label={isEn ? "Company name" : "اسم المنشأة"}>
              <input
                id="profile-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className={fieldClass}
              />
            </Field>
            <button type="submit" disabled={busy} className={primaryBtn}>
              {saving ? (isEn ? "Saving…" : "جارٍ الحفظ…") : isEn ? "Continue" : "متابعة"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onCancelClick()}
              className={cn(
                linkBtn,
                "block w-full text-center disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              {cancelling
                ? isEn
                  ? "Signing out…"
                  : "جارٍ تسجيل الخروج…"
                : isEn
                  ? "Cancel and sign out"
                  : "إلغاء وتسجيل الخروج"}
            </button>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function AuthPage() {
  const search = Route.useSearch();
  const next = search.next;
  const { language } = useLanguage();
  const isEn = language === "en";

  const [view, setView] = useState<Mode>(search.mode ?? "signin");
  const [showCreateAccount, setShowCreateAccount] = useState(false);
  const [needsProfile, setNeedsProfile] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // وضع استعادة كلمة المرور: الجلسة تُنشأ فعليًا عند فتح رابط الاستعادة،
  // فيجب ألا يعيد التوجيه التلقائي المستخدم قبل أن يحدّد كلمة مروره.
  const recoveryRef = useRef(search.mode === "reset");
  const [isRecovery, setIsRecovery] = useState(search.mode === "reset");

  const resetFeedback = () => {
    setError(null);
    setSuccess(null);
  };

  /**
   * الوجهة الفعلية بعد المصادقة — تقرأ الصلاحيات من قاعدة البيانات ثم تنتقل.
   */
  const goAfterAuth = useCallback(async () => {
    let canAccessDashboard = false;
    try {
      const perms = await fetchMyPermissions();
      canAccessDashboard = perms.has(PERMISSIONS.dashboardAccess);
    } catch {
      canAccessDashboard = false;
    }
    const dest = resolvePostAuthDestination({ next, canAccessDashboard });
    window.location.assign(dest);
  }, [next]);

  /**
   * يُستدعى بعد كل مصادقة ناجحة (بريد، جوال، OAuth، أو جلسة موجودة عند
   * فتح الصفحة) بصرف النظر عن الطريقة: يتحقق من اكتمال الملف التعريفي أولًا
   * — إن كان ناقصًا تُفتح نافذة الإكمال الإلزامية ولا ينتقل المستخدم، وإلا
   * تنفَّذ وجهة ما بعد المصادقة الحالية مباشرة كما كانت. مستخدم قديم ملفه
   * مكتمل لا يُقاطَع أبدًا بهذه النافذة.
   */
  const proceedAfterAuth = useCallback(async () => {
    setShowCreateAccount(false);
    const profile = await fetchMyCustomerProfile();
    if (!isProfileComplete(profile)) {
      setNeedsProfile(true);
      setCheckingSession(false);
      return;
    }
    await goAfterAuth();
  }, [goAfterAuth]);

  /**
   * إلغاء إكمال الملف التعريفي — لا تجاوز صامت إلى الوجهة: تسجيل خروج فعلي
   * ثم عودة لشاشة الدخول العادية، حتى لا تبقى جلسة نصف-مكتملة عالقة.
   */
  const onCancelProfileCompletion = useCallback(async () => {
    await supabase.auth.signOut();
    setNeedsProfile(false);
    setView("signin");
    resetFeedback();
  }, []);

  // حالة الجلسة عند الفتح + التقاط حدث الاستعادة.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        recoveryRef.current = true;
        setIsRecovery(true);
        setView("reset");
        setCheckingSession(false);
      }
    });

    void (async () => {
      try {
        // لا تُحتجز الصفحة على شاشة التحقق إن تعذّر الوصول إلى خدمة المصادقة:
        // بعد مهلة قصيرة يُعرض النموذج، ويظهر الخطأ عند أول محاولة فعلية.
        const { data } = await Promise.race([
          supabase.auth.getSession(),
          new Promise<{ data: { session: null } }>((resolve) =>
            setTimeout(() => resolve({ data: { session: null } }), 3000),
          ),
        ]);
        if (!data.session) {
          setCheckingSession(false);
          return;
        }
        // جلسة قائمة: لا نغادر إن كنا في مسار استعادة كلمة المرور، أو إن كان
        // على المستخدم أن يرى تأكيد بريده أولًا.
        if (recoveryRef.current || search.mode === "reset") {
          setIsRecovery(true);
          setView("reset");
          setCheckingSession(false);
          return;
        }
        if (search.mode === "confirmed") {
          setCheckingSession(false);
          return;
        }
        // جلسة موجودة فعليًا (دخول سابق، أو عودة من OAuth) — تمر بنفس فحص
        // اكتمال الملف قبل أي انتقال، تمامًا كطريق تسجيل الدخول المباشر.
        await proceedAfterAuth();
      } catch {
        // تعذّر الوصول إلى خدمة المصادقة: تُعرض الصفحة بشكل طبيعي بدل أن
        // تبقى عالقة على شاشة التحقق، ويظهر الخطأ عند أول محاولة فعلية.
        setCheckingSession(false);
      }
    })();

    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // خطأ قادم من مزوّد خارجي عبر معامل العنوان.
  useEffect(() => {
    if (search.error) {
      setError(
        friendlyError(
          search.error,
          isEn
            ? "Couldn't complete the operation. Try again or use another method."
            : "تعذّر إكمال العملية. حاول مرة أخرى أو استخدم طريقة أخرى.",
          isEn,
        ),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.error]);

  async function onForgot(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    setLoading("forgot");
    // الاستجابة محايدة دائمًا حتى لا يُستدل على وجود الحساب من عدمه.
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth?mode=reset`,
    });
    setLoading(null);
    setSuccess(
      isEn
        ? "If this email is linked to an account, you'll receive a password reset message shortly."
        : "إذا كان هذا البريد مرتبطًا بحساب، ستصلك رسالة لإعادة تعيين كلمة المرور خلال دقائق.",
    );
  }

  async function onResetPassword(e: React.FormEvent) {
    e.preventDefault();
    resetFeedback();
    if (password !== confirmPassword) {
      setError(isEn ? "The passwords don't match." : "كلمتا المرور غير متطابقتين.");
      return;
    }
    setLoading("reset");
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(null);
    if (err) {
      setError(
        friendlyError(
          err.message,
          isEn
            ? "Couldn't update the password. Request a new link."
            : "تعذّر تحديث كلمة المرور. اطلب رابطًا جديدًا.",
          isEn,
        ),
      );
      return;
    }
    recoveryRef.current = false;
    setIsRecovery(false);
    setPassword("");
    setConfirmPassword("");
    setSuccess(isEn ? "Password updated successfully." : "تم تحديث كلمة المرور بنجاح.");
  }

  const busy = loading !== null;

  if (checkingSession) {
    return (
      <div className="mesh-blue grid min-h-screen place-items-center px-4">
        <p className="text-sm text-navy" role="status">
          {isEn ? "Checking your session…" : "جارٍ التحقق من الجلسة…"}
        </p>
      </div>
    );
  }

  return (
    <div className="mesh-blue min-h-screen px-4 py-10 sm:py-16">
      {needsProfile && (
        <ProfileCompletionDialog onSaved={goAfterAuth} onCancel={onCancelProfileCompletion} />
      )}
      <div className="mx-auto w-full max-w-5xl lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-stretch lg:gap-8">
        {/* لوحة العلامة — تظهر على الشاشات الكبيرة فقط */}
        <aside className="hidden rounded-3xl bg-navy p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
          <Link to="/" className="inline-flex">
            <Logo tone="light" />
          </Link>
          <div>
            <h2 className="font-display text-2xl font-semibold leading-snug text-balance">
              {isEn ? "Your AMA BUSINESS SOLUTIONS account" : "حسابك في AMA BUSINESS SOLUTIONS"}
            </h2>
            <p className="mt-4 text-sm leading-[1.9] text-primary-foreground/75">
              {isEn
                ? "Create an account to track your requests and access your services in one place."
                : "أنشئ حسابًا لمتابعة طلباتك والوصول إلى خدماتك في مكان واحد."}
            </p>
          </div>
          <p className="text-xs text-primary-foreground/60">
            {isEn
              ? "Your data is kept private and never shared with any third party."
              : "بياناتك محفوظة ولا تُشارك مع أي جهة خارجية."}
          </p>
        </aside>

        <main className="w-full">
          <div className="mx-auto w-full max-w-md rounded-3xl border border-hairline bg-background p-6 shadow-lift sm:p-8 lg:max-w-none">
            <Link to="/" className="mb-6 inline-flex lg:hidden">
              <Logo />
            </Link>

            {/* ---------------- تأكيد البريد ---------------- */}
            {view === "confirmed" ? (
              <>
                <h1 className="font-display text-2xl font-semibold text-navy">
                  {isEn ? "Confirm your email" : "تأكيد البريد"}
                </h1>
                <div className="mt-5 space-y-4">
                  {search.error ? (
                    <Notice kind="error">
                      {isEn
                        ? "Couldn't confirm your email — the link may be expired or already used. Create the account again or request a new link."
                        : "تعذّر تأكيد البريد الإلكتروني — قد يكون الرابط منتهي الصلاحية أو مستخدمًا من قبل. أنشئ الحساب مرة أخرى أو اطلب رابطًا جديدًا."}
                    </Notice>
                  ) : (
                    <Notice kind="success">
                      {isEn
                        ? "Your email has been confirmed. You can sign in now."
                        : "تم تأكيد بريدك الإلكتروني. يمكنك تسجيل الدخول الآن."}
                    </Notice>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      resetFeedback();
                      setView("signin");
                    }}
                    className={primaryBtn}
                  >
                    {isEn ? "Go to sign in" : "الانتقال إلى تسجيل الدخول"}
                  </button>
                </div>
              </>
            ) : view === "reset" ? (
              /* ---------------- تعيين كلمة مرور جديدة ---------------- */
              <>
                <h1 className="font-display text-2xl font-semibold text-navy">
                  {isEn ? "Set a new password" : "تعيين كلمة مرور جديدة"}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {isEn
                    ? "Choose a new password for your account."
                    : "اختر كلمة مرور جديدة لحسابك."}
                </p>

                <div aria-live="polite" className="mt-5 space-y-3 empty:mt-0">
                  {error && <Notice kind="error">{error}</Notice>}
                  {success && <Notice kind="success">{success}</Notice>}
                </div>

                {success ? (
                  <button
                    type="button"
                    onClick={() => {
                      resetFeedback();
                      setView("signin");
                    }}
                    className={cn(primaryBtn, "mt-5")}
                  >
                    {isEn ? "Sign in" : "تسجيل الدخول"}
                  </button>
                ) : isRecovery ? (
                  <form onSubmit={onResetPassword} className="mt-5 space-y-4">
                    <PasswordField
                      id="new-password"
                      label={isEn ? "New password" : "كلمة المرور الجديدة"}
                      value={password}
                      onChange={setPassword}
                      autoComplete="new-password"
                      isEn={isEn}
                      hint={isEn ? "At least 8 characters." : "٨ أحرف على الأقل."}
                    />
                    <PasswordField
                      id="confirm-new-password"
                      label={isEn ? "Confirm password" : "تأكيد كلمة المرور"}
                      value={confirmPassword}
                      onChange={setConfirmPassword}
                      autoComplete="new-password"
                      isEn={isEn}
                    />
                    <button type="submit" disabled={busy} className={primaryBtn}>
                      {loading === "reset"
                        ? isEn
                          ? "Saving…"
                          : "جارٍ الحفظ…"
                        : isEn
                          ? "Save password"
                          : "حفظ كلمة المرور"}
                    </button>
                  </form>
                ) : (
                  <div className="mt-5 space-y-4">
                    <Notice kind="info">
                      {isEn
                        ? "The reset link is invalid or has expired. Request a new one."
                        : "رابط إعادة التعيين غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا."}
                    </Notice>
                    <button
                      type="button"
                      onClick={() => {
                        resetFeedback();
                        setView("forgot");
                      }}
                      className={primaryBtn}
                    >
                      {isEn ? "Request a new link" : "طلب رابط جديد"}
                    </button>
                  </div>
                )}
              </>
            ) : view === "forgot" ? (
              /* ---------------- نسيت كلمة المرور ---------------- */
              <>
                <h1 className="font-display text-2xl font-semibold text-navy">
                  {isEn ? "Recover your password" : "استعادة كلمة المرور"}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {isEn
                    ? "Enter your email and we'll send you a link to reset your password."
                    : "أدخل بريدك الإلكتروني وسنرسل لك رابطًا لإعادة تعيين كلمة المرور."}
                </p>

                <div aria-live="polite" className="mt-5 space-y-3 empty:mt-0">
                  {error && <Notice kind="error">{error}</Notice>}
                  {success && <Notice kind="success">{success}</Notice>}
                </div>

                <form onSubmit={onForgot} className="mt-5 space-y-4">
                  <Field id="forgot-email" label={isEn ? "Email" : "البريد الإلكتروني"}>
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      dir="ltr"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={fieldClass}
                    />
                  </Field>
                  <button type="submit" disabled={busy} className={primaryBtn}>
                    {loading === "forgot"
                      ? isEn
                        ? "Sending…"
                        : "جارٍ الإرسال…"
                      : isEn
                        ? "Send reset link"
                        : "إرسال رابط الاستعادة"}
                  </button>
                </form>

                <p className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      resetFeedback();
                      setView("signin");
                    }}
                    className={linkBtn}
                  >
                    {isEn ? "Back to sign in" : "العودة إلى تسجيل الدخول"}
                  </button>
                </p>
              </>
            ) : (
              /* ---------------- تسجيل الدخول ---------------- */
              <>
                <h1 className="font-display text-2xl font-semibold text-navy">
                  {isEn ? "Sign in" : "تسجيل الدخول"}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {isEn
                    ? "Sign in to your account to continue."
                    : "سجّل الدخول إلى حسابك للمتابعة."}
                </p>

                <div className="mt-6">
                  <AuthMethodForms mode="signin" next={next} onAuthed={proceedAfterAuth} />
                </div>

                {/* لا تبويب علوي لإنشاء حساب — فقط رابط أسفل النموذج، يفتح نافذة. */}
                <p className="mt-6 text-center text-sm text-muted-foreground">
                  {isEn ? "Don't have an account? " : "ليس لديك حساب؟ "}
                  <button
                    type="button"
                    onClick={() => setShowCreateAccount(true)}
                    className="font-semibold text-primary underline underline-offset-2 hover:text-secondary"
                  >
                    {isEn ? "Create account" : "إنشاء حساب"}
                  </button>
                </p>
              </>
            )}
          </div>
        </main>
      </div>

      <CreateAccountDialog
        open={showCreateAccount}
        onOpenChange={setShowCreateAccount}
        next={next}
        onAuthed={proceedAfterAuth}
      />
    </div>
  );
}
