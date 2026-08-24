import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { leadStatusLabel } from "@/data/lead-status";
import { PERMISSIONS, fetchPointsBalance } from "@/lib/permissions";
import { referralUrl } from "@/lib/referral";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin_/referrals")({
  head: () => ({
    meta: [
      { title: "إحالاتي ونقاطي | AMA BUSINESS SOLUTIONS" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReferralsPage,
});

type ReferredRequest = {
  id: string;
  name: string;
  company: string | null;
  service: string;
  status: string;
  service_value: number | null;
  value_confirmed_at: string | null;
  created_at: string;
};

type LedgerEntry = {
  id: string;
  points: number;
  reason: string;
  created_at: string;
  reverses_id: string | null;
};

const money = (v: number) => new Intl.NumberFormat("ar-SA").format(v);
const formatDate = (iso: string) => new Date(iso).toLocaleDateString("ar-SA");

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-hairline bg-background p-4 shadow-soft">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tabular-nums text-navy">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ReferralsPage() {
  const { user, permissions } = useRouteContext({ from: "/_authenticated" });
  const [code, setCode] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [rows, setRows] = useState<ReferredRequest[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const canSeePoints = permissions.has(PERMISSIONS.pointsReadOwn);
  // قيمة المبيعات تُخفى تمامًا عن المسوّق (لا يملك requests.read_all)، ويراها
  // الموظف الذي يستخدم هذه الصفحة نفسها لعرض إحالاته.
  const canViewSalesValue = permissions.has(PERMISSIONS.requestsReadAll);

  const load = useCallback(async () => {
    setLoading(true);

    const profile = await supabase
      .from("staff_profiles")
      .select("referral_code, referral_enabled")
      .eq("user_id", user.id)
      .maybeSingle();
    setCode(profile.data?.referral_code ?? null);
    setEnabled(Boolean(profile.data?.referral_enabled));

    // مقيّد صراحةً بإحالاتي. المسوّق مقيَّد أصلًا بـRLS، والموظف يرى الجميع
    // فيحتاج هذا الشرط ليعني الجدول "إحالاتي أنا" لا كل العملاء.
    const reqs = await supabase
      .from("service_requests")
      .select("id, name, company, service, status, service_value, value_confirmed_at, created_at")
      .eq("referrer_user_id", user.id)
      .order("created_at", { ascending: false });
    if (reqs.error) toast.error("تعذّر تحميل الإحالات: " + reqs.error.message);
    setRows((reqs.data ?? []) as ReferredRequest[]);

    if (canSeePoints) {
      const led = await supabase
        .from("points_ledger")
        .select("id, points, reason, created_at, reverses_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setLedger((led.data ?? []) as LedgerEntry[]);
      setBalance(await fetchPointsBalance(user.id));
    }

    setLoading(false);
  }, [user.id, canSeePoints]);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => {
    const confirmed = rows.filter((r) => r.value_confirmed_at !== null);
    return {
      count: rows.length,
      confirmed: confirmed.length,
      value: confirmed.reduce((sum, r) => sum + Number(r.service_value ?? 0), 0),
    };
  }, [rows]);

  const link = code ? referralUrl(code) : null;

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("تم نسخ الرابط.");
    } catch {
      toast.error("تعذّر النسخ، انسخ الرابط يدويًا.");
    }
  }

  return (
    <AdminShell
      title="إحالاتي ونقاطي"
      description="رابط الإحالة الخاص بك، والعملاء الذين وصلوا عن طريقه، وسجل نقاطك."
    >
      {/* رابط الإحالة */}
      <section className="rounded-2xl border border-hairline bg-background p-5 shadow-soft">
        <h2 className="text-sm font-bold text-navy">رابط الإحالة الخاص بك</h2>
        {enabled && link ? (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 overflow-x-auto rounded-xl border border-hairline bg-mist px-4 py-2.5 text-sm text-navy"
              >
                {link}
              </code>
              <button
                type="button"
                onClick={copyLink}
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary"
              >
                نسخ الرابط
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              كل من يفتح هذا الرابط ويرسل طلبًا يُنسب إليك تلقائيًا. الرابط لا يكشف بريدك أو أي
              بيانات شخصية.
            </p>
          </>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-hairline p-4 text-sm text-muted-foreground">
            لم يُفعَّل رابط إحالة لحسابك بعد. تواصل مع مدير النظام لتفعيله.
          </p>
        )}
      </section>

      {/* مؤشرات */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="عملاء محالون" value={String(totals.count)} />
        <Stat label="طلبات مكتملة" value={String(totals.confirmed)} />
        {canViewSalesValue && (
          <Stat
            label="إجمالي قيمة الخدمات"
            value={`${money(totals.value)} ر.س`}
            hint="للطلبات المؤكدة فقط"
          />
        )}
        {canSeePoints && (
          <Stat label="رصيد النقاط" value={money(balance)} hint="محسوب من سجل النقاط" />
        )}
      </div>

      {/* العملاء */}
      <h2 className="mt-8 text-sm font-bold text-navy">العملاء القادمون من رابطك</h2>
      {loading ? (
        <p className="mt-3 text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : rows.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
          لا توجد إحالات بعد. شارك رابطك لتبدأ.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-hairline bg-background p-4 shadow-soft"
            >
              <div className="min-w-40 flex-1">
                <p className="font-bold text-navy">
                  {r.name}
                  {r.company && (
                    <span className="mr-2 text-xs font-normal text-muted-foreground">
                      {r.company}
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">{r.service}</p>
              </div>
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy/75">
                {leadStatusLabel(r.status)}
              </span>
              {canViewSalesValue && r.value_confirmed_at && r.service_value !== null && (
                <span className="rounded-full bg-growth/10 px-3 py-1 text-xs font-semibold text-growth">
                  {money(Number(r.service_value))} ر.س
                </span>
              )}
              <span className="text-xs text-muted-foreground">{formatDate(r.created_at)}</span>
            </li>
          ))}
        </ul>
      )}

      {/* سجل النقاط */}
      {canSeePoints && (
        <>
          <h2 className="mt-8 text-sm font-bold text-navy">سجل النقاط</h2>
          {ledger.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-hairline bg-background p-6 text-center text-sm text-muted-foreground">
              لا توجد حركات نقاط بعد.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {ledger.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-background px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-navy">{e.reason}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(e.created_at)}</p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-3 py-1 text-sm font-bold tabular-nums",
                      Number(e.points) < 0
                        ? "bg-destructive/10 text-destructive"
                        : "bg-growth/10 text-growth",
                    )}
                  >
                    {Number(e.points) > 0 ? "+" : ""}
                    {money(Number(e.points))}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            النقاط سجل تفصيلي لا رقمًا مخزَّنًا: كل حركة مرتبطة بطلب وقاعدة احتساب وتاريخ، والتصحيح
            يتم بحركة عكسية لا بتعديل الرصيد. سياسة قيمة النقطة وتحويلها إلى مكافآت غير معتمدة بعد
            وتُضبط من إعدادات النظام.
          </p>
        </>
      )}
    </AdminShell>
  );
}
