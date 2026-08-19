import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState, useRouteContext } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "./navigation";
import { fetchPendingReviewCount, onPendingChanged } from "@/lib/admin-review";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";

/** أيقونات خطية موحّدة (نفس أسلوب أيقونات الموقع، بلا مكتبة إضافية). */
const paths: Record<string, string> = {
  home: "M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z",
  briefcase: "M3 8h18v11H3zM8 8V6a2 2 0 012-2h4a2 2 0 012 2v2",
  layers: "M12 3l9 5-9 5-9-5 9-5zM3 14l9 5 9-5",
  inbox: "M3 13h5l1 3h6l1-3h5M3 13l2-8h14l2 8v6H3z",
  bell: "M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1",
  users:
    "M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 7a3 3 0 100 6 3 3 0 000-6zM21 19v-1a4 4 0 00-3-3.9",
  shield: "M12 3l8 3v6c0 4.5-3.2 7.9-8 9-4.8-1.1-8-4.5-8-9V6z",
  share: "M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v13",
  quote: "M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z",
  document: "M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM13 3v6h6M9 13h6M9 17h6",
  cog: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 13a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
  logout: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9",
};

function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-[18px] w-[18px]", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <path d={paths[name] ?? paths["layers"]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * كل عنصر تنقّل مرتبط بصلاحية. الإخفاء هنا لتجربة استخدام نظيفة فقط — المنع
 * الحقيقي في RLS، فمن يكتب الرابط يدويًا يصل إلى صفحة لا تُرجع له بيانات.
 */
const mainNav = [
  { to: "/admin" as const, label: "الرئيسية", icon: "home", perm: PERMISSIONS.dashboardAccess },
  {
    to: "/admin/review" as const,
    label: "طلبات المراجعة",
    icon: "bell",
    perm: PERMISSIONS.requestsApprove,
  },
  {
    to: "/admin/requests" as const,
    label: "طلبات الخدمات",
    icon: "inbox",
    perm: PERMISSIONS.requestsReadAll,
  },
  {
    to: "/admin/customers" as const,
    label: "العملاء",
    icon: "users",
    perm: PERMISSIONS.requestsReadAll,
  },
  {
    to: "/admin/referrals" as const,
    label: "إحالاتي ونقاطي",
    icon: "share",
    perm: PERMISSIONS.referralsOwn,
  },
  {
    to: "/admin/points" as const,
    label: "سجل النقاط",
    icon: "document",
    perm: PERMISSIONS.pointsReadAll,
  },
  {
    to: "/admin/projects" as const,
    label: "الأعمال",
    icon: "briefcase",
    perm: PERMISSIONS.catalogManage,
  },
  {
    to: "/admin/services" as const,
    label: "الخدمات",
    icon: "layers",
    perm: PERMISSIONS.catalogManage,
  },
  {
    to: "/admin/testimonials" as const,
    label: "آراء العملاء",
    icon: "quote",
    perm: PERMISSIONS.catalogManage,
  },
  {
    to: "/admin/articles" as const,
    label: "المقالات",
    icon: "document",
    perm: PERMISSIONS.contentManage,
  },
];

const adminNav = [
  {
    to: "/admin/users" as const,
    label: "المستخدمون والصلاحيات",
    icon: "shield",
    perm: PERMISSIONS.usersRead,
  },
  {
    to: "/admin/settings" as const,
    label: "إعدادات التواصل",
    icon: "cog",
    perm: PERMISSIONS.settingsManage,
  },
];

function NavList({
  onNavigate,
  pendingCount = 0,
  permissions,
}: {
  onNavigate?: () => void;
  pendingCount?: number;
  permissions: Set<string>;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const visibleMain = mainNav.filter((n) => permissions.has(n.perm));
  const visibleAdmin = adminNav.filter((n) => permissions.has(n.perm));

  const item = (to: string, label: string, icon: string) => {
    // "/admin" يجب أن يكون نشطًا فقط عند تطابق تام، وإلا لظلّ نشطًا في كل الصفحات.
    const active = to === "/admin" ? pathname === "/admin" : pathname.startsWith(to);
    const badge = to === "/admin/review" && pendingCount > 0 ? pendingCount : null;
    return (
      <li key={to}>
        <Link
          to={to}
          onClick={onNavigate}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            active
              ? "bg-sky font-bold text-primary"
              : "font-medium text-navy/70 hover:bg-mist hover:text-navy",
          )}
        >
          <Icon name={icon} />
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {badge !== null && (
            <span
              aria-label={`${badge} بانتظار المراجعة`}
              className="grid min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-5 text-primary-foreground"
            >
              {badge > 99 ? "99+" : badge}
            </span>
          )}
        </Link>
      </li>
    );
  };

  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
      <ul className="flex flex-col gap-1">{visibleMain.map((n) => item(n.to, n.label, n.icon))}</ul>
      {visibleAdmin.length > 0 && (
        <div>
          <span className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-navy/35">
            الإدارة
          </span>
          <ul className="mt-2 flex flex-col gap-1">
            {visibleAdmin.map((n) => item(n.to, n.label, n.icon))}
          </ul>
        </div>
      )}
      <div className="mt-auto">
        <ul className="flex flex-col gap-1 border-t border-hairline pt-4">
          {item("/portfolio", "عرض الموقع", "briefcase")}
        </ul>
      </div>
    </nav>
  );
}

/**
 * هيكل لوحة التحكم — شريط جانبي ثابت على اليمين (RTL) في الشاشات الكبيرة،
 * ودُرج منزلق فوق المحتوى في الجوال واللوحي. يوحّد التنقّل بدل تكراره في كل صفحة.
 */
export function AdminShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // مجموعة الصلاحيات محسوبة في حارس /_authenticated من قاعدة البيانات.
  const { permissions } = useRouteContext({ from: "/_authenticated" });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  // شارة "طلبات المراجعة" — تُعاد عند فتح اللوحة/تغيّر الصفحة، وتتحدّث فورًا
  // أيضًا عبر إشارة notifyPendingChanged() التي تُطلقها صفحة المراجعة بعد أي
  // اعتماد/رفض/حذف، دون الحاجة إلى تنقّل بين الصفحات.
  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      fetchPendingReviewCount().then((count) => {
        if (!cancelled) setPendingCount(count);
      });
    };
    refresh();
    const unsubscribe = onPendingChanged(refresh);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [pathname]);

  // إغلاق الدرج عند الانتقال لصفحة أخرى، ومنع تمرير الخلفية أثناء فتحه.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const sidebarBody = (
    <>
      <div className="border-b border-hairline p-5">
        <Link to="/">
          <Logo tone="dark" />
        </Link>
        <span className="mt-3 block text-xs font-semibold text-muted-foreground">لوحة التحكم</span>
      </div>
      <NavList
        onNavigate={() => setOpen(false)}
        pendingCount={pendingCount}
        permissions={permissions}
      />
      <div className="border-t border-hairline p-4">
        {email && (
          <p dir="ltr" className="mb-3 truncate px-3 text-start text-xs text-muted-foreground">
            {email}
          </p>
        )}
        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-navy/70 transition-colors hover:bg-mist hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Icon name="logout" />
          تسجيل الخروج
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-mist">
      {/* الشريط الجانبي الثابت — يمين الشاشة في RTL */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-72 flex-col border-e border-hairline bg-background lg:flex">
        {sidebarBody}
      </aside>

      {/* درج الجوال واللوحي */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-navy/40 backdrop-blur-sm"
          />
          <aside className="absolute inset-y-0 start-0 flex w-[17rem] max-w-[85vw] flex-col border-e border-hairline bg-background shadow-lift">
            {sidebarBody}
          </aside>
        </div>
      )}

      <div className="lg:ms-72">
        <header className="sticky top-0 z-30 border-b border-hairline bg-background/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <Link to="/">
              <Logo tone="dark" />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="فتح القائمة"
              aria-expanded={open}
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-hairline text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
          <h1 className="font-display text-2xl font-semibold text-navy sm:text-3xl">{title}</h1>
          {description && (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
          )}
          <div className="mt-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
