import { motion } from "motion/react";
import { Link } from "@tanstack/react-router";
import type { Solution } from "@/data/site";
import { WhyUsIcon, type WhyUsIconName } from "@/components/ui/vectors";
import { cn } from "@/lib/utils";
import { motionDistance, motionDuration, motionEase } from "@/lib/motion-tokens";

/** أدنى شكل تحتاجه البطاقة — يقبل Solution الثابتة أو Service المدمجة من القاعدة معًا. */
type SolutionCardData = Pick<Solution, "id" | "title" | "desc" | "icon" | "image">;

// أسماء أيقونات مكتبة WhyUsIcons المتّجهة. أي خدمة يحمل حقل icon فيها أحد
// هذه الأسماء يُرسَم من المكتبة الأحدث؛ وإلا يعود للأيقونات القديمة أدناه
// (فتبقى الخدمات الأصلية بأيقوناتها كما هي).
const WHY_US_ICON_NAMES = [
  "strategy",
  "layers",
  "team",
  "rocket",
  "screen",
  "gear",
  "grid",
  "star",
  "network",
] as const satisfies readonly WhyUsIconName[];

function ServiceGlyph({ name }: { name: string }) {
  if ((WHY_US_ICON_NAMES as readonly string[]).includes(name)) {
    return <WhyUsIcon name={name as WhyUsIconName} />;
  }
  return <Icon name={name} />;
}

const icons: Record<string, string> = {
  rocket: "M5 19l3-1 8-8a3 3 0 10-4-4l-8 8-1 3 2 2z",
  monitor: "M3 5h18v11H3zM8 20h8",
  trending: "M3 17l6-6 4 4 8-8M21 7v5h-5",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM4 12h2m12 0h2M12 4v2m0 12v2",
  layers: "M12 3l9 5-9 5-9-5 9-5zM3 14l9 5 9-5",
  users:
    "M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 7a3 3 0 100 6 3 3 0 000-6zM21 19v-1a4 4 0 00-3-3.9",
};

export function Icon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d={icons[name] ?? icons["layers"]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SolutionCard({
  s,
  index = 0,
  accentChip = "bg-sky text-primary",
}: {
  s: SolutionCardData;
  index?: number;
  /** شارة تمييز الفئة (لون خلفية/نص الأيقونة) — تُمرَّر من الفئة الرئيسية الحالية في /solutions. */
  accentChip?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: motionDistance.reveal }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionDuration.reveal, delay: (index % 3) * 0.05, ease: motionEase }}
      className="h-full"
    >
      <motion.div whileHover={{ y: -6 }} className="h-full">
        <Link
          to="/solutions/$slug"
          params={{ slug: s.id }}
          className="group flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-background shadow-soft transition-shadow hover:shadow-lift"
        >
          {s.image && (
            <div className="overflow-hidden">
              <img
                src={s.image}
                alt=""
                aria-hidden
                width={640}
                height={360}
                className="h-40 w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              />
            </div>
          )}
          <div className="flex flex-1 flex-col p-6">
            <span
              className={cn(
                "grid h-11 w-11 place-items-center rounded-2xl transition-colors",
                accentChip,
              )}
            >
              <ServiceGlyph name={s.icon} />
            </span>
            <h3 className="mt-4 text-lg font-bold text-navy">{s.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              تفاصيل الحل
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
