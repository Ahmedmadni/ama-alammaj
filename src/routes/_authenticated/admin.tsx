import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminShell } from "@/components/masar/admin-shell";

const title = "لوحة التحكم | شركة العماج AMA";
const description =
  "لوحة تحكم موقع شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA).";

export const Route = createFileRoute("/_authenticated/admin")({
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
  component: AdminHome,
});

const cards = [
  { to: "/admin/projects" as const, label: "الأعمال", desc: "إضافة وتعديل الأعمال المعروضة في الموقع." },
  { to: "/admin/services" as const, label: "الخدمات", desc: "إدارة الخدمات والحلول." },
  { to: "/admin/requests" as const, label: "طلبات الخدمات", desc: "متابعة الطلبات الواردة." },
  { to: "/admin/customers" as const, label: "العملاء", desc: "قاعدة بيانات العملاء." },
  { to: "/admin/testimonials" as const, label: "آراء العملاء", desc: "إدارة آراء العملاء." },
  { to: "/admin/users" as const, label: "المستخدمون والصلاحيات", desc: "منح صلاحيات الإدارة." },
];

function AdminHome() {
  return (
    <AdminShell title="لوحة التحكم" description="اختر القسم الذي تريد إدارته.">
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="rounded-2xl border border-hairline bg-background p-5 transition-colors hover:border-primary"
          >
            <span className="block text-base font-bold text-navy">{c.label}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{c.desc}</span>
          </Link>
        ))}
      </div>
    </AdminShell>
  );
}
