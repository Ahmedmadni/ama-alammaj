/**
 * صورة العميل في بطاقات الآراء: صورة مرفوعة إن وُجدت، وإلا فيكتور خطي حسب
 * الجنس المسجَّل، وإلا فيكتور رجل كخيار افتراضي. لا صورة = لا يعني حرفين
 * فارغين، بل شكل موحّد لا يظهر أبدًا بلا محتوى.
 */
type Gender = "male" | "female" | null | undefined;

function MaleGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[60%] w-[60%]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <circle cx="12" cy="8" r="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 20c0-4.4 3.1-7.4 7-7.4s7 3 7 7.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FemaleGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[60%] w-[60%]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden
    >
      <circle cx="12" cy="8" r="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8.6 6.5c-.9 1.7-1.1 4-.6 6.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.4 6.5c.9 1.7 1.1 4 .6 6.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 20c0-4.4 3.1-7.4 7-7.4s7 3 7 7.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PersonAvatar({
  avatarUrl,
  gender,
  name,
  className = "h-9 w-9",
}: {
  avatarUrl?: string | null | undefined;
  gender?: Gender;
  name: string;
  className?: string;
}) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-sky text-primary ${className}`}
    >
      {gender === "female" ? <FemaleGlyph /> : <MaleGlyph />}
    </span>
  );
}
