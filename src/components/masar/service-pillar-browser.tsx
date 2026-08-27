import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SolutionCard } from "@/components/masar/solution-card";
import { groupServicesByPillar } from "@/data/service-pillars";
import { cn } from "@/lib/utils";
import type { Service } from "@/data/services";

/**
 * تصفّح الخدمات عبر ثلاث فئات تنظيمية رئيسية (تبويبات) ← الخدمات الفرعية
 * الفعلية داخل كل فئة. الفئات الثلاث تُنظّم التنقل فقط؛ الخدمات الفرعية هي
 * الوحدة القابلة للطلب فعليًا (رابطها المباشر /solutions/$slug ثابت بصرف
 * النظر عن التبويب النشط). يُستخدم في /solutions كاملًا وفي الرئيسية بنسخة
 * مصغّرة (maxPerPillar) دون تكرار منطق التبويبات.
 */
export function ServicePillarBrowser({
  services,
  maxPerPillar,
}: {
  services: Service[];
  /** يحدّ عدد بطاقات الخدمة الظاهرة داخل كل تبويب (للنسخة المصغّرة في الرئيسية). */
  maxPerPillar?: number;
}) {
  const groups = groupServicesByPillar(services);
  if (groups.length === 0) return null;

  return (
    <Tabs defaultValue={groups[0]!.pillar.id} dir="rtl">
      <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0">
        <TabsList className="h-auto w-max gap-1.5 rounded-full bg-mist p-1.5 sm:w-full sm:justify-start">
          {groups.map((g) => (
            <TabsTrigger
              key={g.pillar.id}
              value={g.pillar.id}
              className="rounded-full px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-navy transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-soft"
            >
              {g.pillar.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {groups.map((g) => {
        const items = maxPerPillar ? g.services.slice(0, maxPerPillar) : g.services;
        return (
          <TabsContent key={g.pillar.id} value={g.pillar.id} className="mt-6 focus-visible:ring-0">
            <div className={cn("grid gap-4 sm:grid-cols-2", items.length > 1 && "lg:grid-cols-3")}>
              {items.map((s, i) => (
                <SolutionCard key={s.id} s={s} index={i} accentChip={g.pillar.accentChip} />
              ))}
            </div>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
