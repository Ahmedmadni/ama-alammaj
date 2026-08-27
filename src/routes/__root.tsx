import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { FloatingContact } from "@/components/masar/floating-contact";
import { PwaRegister } from "@/components/masar/pwa-register";
import { SplashScreen } from "@/components/ui/splash-screen";
import { Toaster } from "@/components/ui/sonner";
import { PrivacyConsent } from "@/components/ui/privacy-consent";
import { LanguageProvider } from "@/lib/i18n";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "AMA BUSINESS SOLUTIONS | الخدمات المتكاملة لحلول الأعمال" },
      {
        name: "description",
        content: "AMA BUSINESS SOLUTIONS — حلول أعمال ونمو متكاملة.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      // إثبات ملكية الموقع في Google Search Console
      {
        name: "google-site-verification",
        content: "HPXL10aA-MTc2npsFVfLS96qDdSaKXM-UGFHePGCqpE",
      },
      // بيانات PWA: لون الشريط العلوي/شاشة البداية بنفس navy الرسمي.
      { name: "theme-color", content: "#0a104c" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "AMA" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Alexandria:wght@400;500;600;700;800;900&display=swap",
      },
      // ?v=2 لكسر ذاكرة تخزين المتصفح المؤقتة للفافيكون القديمة — المتصفحات
      // تُبقي الفافيكون في ذاكرة تخزين طويلة الأمد خاصة بها لا يُبطلها حتى
      // إعادة النشر بمحتوى مطابق للمسار نفسه؛ تغيير الرابط فعليًا هو الطريقة
      // الموثوقة الوحيدة لإجبار جلب النسخة الحالية من الشعار المعتمد.
      { rel: "icon", href: "/favicon.png?v=2", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png?v=2" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
    // ملاحظة: سكربت أداة الترجمة الخارجية Elfsight لم يعد يُحمَّل هنا عالميًا
    // على مستوى الموقع. كان تحميله لكل زائر على كل صفحة يمنحه فرصة ترجمة
    // الصفحة تلقائيًا من تلقاء نفسه (سلوك تكتشفه/تُفعّله منصتهم عن بُعد ولا
    // نملك تحكمًا بردّه) قبل أي تفاعل فعلي من المستخدم — وهذا ما كان يُنتج
    // تبديل لغة صامتًا. يُحمَّل الآن حصرًا وبشكل كسول من ElfsightTranslator،
    // فقط حين يختار المستخدم الإنجليزية صراحة أو عند استئناف اختيار محفوظ
    // مسبقًا لها (راجع src/components/ui/elfsight-translator.tsx).
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // زر التواصل العائم خاص بزوّار الموقع، ولا يظهر داخل لوحة التحكم حيث
  // يتعارض مع الشريط الجانبي ويحجب زر تسجيل الخروج.
  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");
  // شاشة التحميل خاصة بالصفحة الرئيسية فقط — أول دخول لها في الجلسة.
  const isHome = pathname === "/";

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <MotionConfig reducedMotion="user">
          <a
            href="#main-content"
            className="fixed start-4 top-3 z-[200] -translate-y-24 rounded-xl bg-navy px-4 py-3 text-sm font-bold text-primary-foreground shadow-lift transition-transform focus:translate-y-0 motion-reduce:transition-none"
          >
            تخطَّ إلى المحتوى الرئيسي
          </a>
          {isHome && <SplashScreen />}
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <div id="main-content" tabIndex={-1} className="outline-none">
            <Outlet />
          </div>
          {!isAdminArea && <FloatingContact />}
          {!isAdminArea && <PrivacyConsent />}
          <PwaRegister />
          <Toaster position="top-center" richColors />
        </MotionConfig>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
