import { motion } from "motion/react";
import { Link } from "@tanstack/react-router";
import type { ServicePillarTaxonomy } from "@/data/service-taxonomy";
import { useLanguage } from "@/lib/i18n";
import { motionDistance, motionDuration, motionEase } from "@/lib/motion-tokens";

/**
 * بطاقة قطاع رئيسي (Pillar) — الوحدة المعروضة في الرئيسية و/solutions.
 * كل قطاع له صورته الصريحة الخاصة به فقط (لا احتياط صورة مشترك بين
 * القطاعات الثلاثة)، وتقود إلى صفحة القطاع التي تعرض مجموعات الخدمة
 * وخدماتها الفرعية الفعلية.
 */
export function PillarCard({
  pillar,
  index = 0,
}: {
  pillar: ServicePillarTaxonomy;
  index?: number;
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const subServiceCount = pillar.groups.reduce((n, g) => n + g.subServices.length, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: motionDistance.reveal }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionDuration.reveal, delay: (index % 3) * 0.06, ease: motionEase }}
      className="h-full"
    >
      <motion.div whileHover={{ y: -6 }} className="h-full">
        <Link
          to="/solutions/$slug"
          params={{ slug: pillar.slug }}
          className="group flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-background shadow-soft transition-shadow hover:shadow-lift"
        >
          <div className="overflow-hidden">
            <img
              src={pillar.image}
              alt=""
              aria-hidden
              width={640}
              height={360}
              className="h-44 w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          </div>
          <div className="flex flex-1 flex-col p-6">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {isEn
                ? `${pillar.groups.length} groups · ${subServiceCount} services`
                : `${pillar.groups.length} مجموعات · ${subServiceCount} خدمة`}
            </span>
            <h3 className="mt-3 text-lg font-bold text-navy">
              {isEn ? pillar.titleEn : pillar.titleAr}
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
              {isEn ? pillar.descriptionEn : pillar.descriptionAr}
            </p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              {isEn ? "Explore services" : "استعرض الخدمات"}
              <span className="transition-transform group-hover:-translate-x-1" aria-hidden>
                ←
              </span>
            </span>
          </div>
        </Link>
      </motion.div>
    </motion.div>
  );
}
