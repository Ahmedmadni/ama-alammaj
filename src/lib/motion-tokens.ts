/**
 * لغة الحركة المشتركة للواجهة. إبقاء هذه القيم في مصدر واحد يمنع اختلاف
 * الإيقاع بين الأقسام، ويسهّل تخفيف الحركة أو معايرتها بعد الاختبارات.
 */
export const motionEase = [0.22, 1, 0.36, 1] as const;

export const motionDuration = {
  micro: 0.22,
  reveal: 0.55,
  crossfade: 0.36,
  counter: 1.4,
  hero: 1.4,
} as const;

export const motionDistance = {
  reveal: 24,
  heroExit: -30,
  cardExit: -12,
} as const;

export const motionStagger = {
  fast: 0.05,
  default: 0.065,
} as const;
