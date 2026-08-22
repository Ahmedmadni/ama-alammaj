/**
 * نقطة تركيب أداة الترجمة الخارجية (Elfsight Website Translator). سكربت
 * platform.js (يُحمَّل مرة واحدة على مستوى الموقع في __root.tsx) يمسح DOM
 * بحثًا عن هذا الـ class تحديدًا ويُركِّب واجهته بنفسه — لا حالة React هنا،
 * والـ class نفسه معرّف من Elfsight ويجب أن يبقى كما هو حرفيًا.
 */
export function ElfsightTranslator() {
  return (
    <div className="elfsight-app-43a05ca8-4b45-4117-952c-eb1565e05d55" data-elfsight-app-lazy="" />
  );
}
