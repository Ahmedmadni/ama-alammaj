/**
 * نقطة تركيب أداة الترجمة الخارجية (Elfsight Website Translator). سكربت
 * platform.js (يُحمَّل مرة واحدة على مستوى الموقع في __root.tsx) يمسح DOM
 * بحثًا عن هذا الـ class تحديدًا ويُركِّب واجهته بنفسه — لا حالة React هنا،
 * والـ class نفسه معرّف من Elfsight ويجب أن يبقى كما هو حرفيًا.
 *
 * الحاوية الخارجية بارتفاع ثابت (h-9) مع overflow-hidden لقصّ سطر
 * "Free Website Translator Widget by Elfsight" الذي يضيفه Elfsight أسفل
 * الزر — هذا تحكّم بصري من جهتنا فقط (لا نعدّل كود الودجت نفسها)، ويطابق
 * ارتفاع بقية عناصر التحكم في الهيدر (كزر القائمة h-10). أي تخصيص أعمق
 * لشكل/ألوان الزر نفسه (ليطابق هوية الموقع تمامًا) يجب أن يتم من محرر
 * الودجت في لوحة Elfsight — استهداف تنسيقات داخلية غير موثّقة بـ CSS من
 * جهتنا هش وقد ينكسر مع أي تحديث لهم.
 */
export function ElfsightTranslator() {
  return (
    <div className="flex h-9 items-start overflow-hidden">
      <div
        className="elfsight-app-43a05ca8-4b45-4117-952c-eb1565e05d55"
        data-elfsight-app-lazy=""
      />
    </div>
  );
}
