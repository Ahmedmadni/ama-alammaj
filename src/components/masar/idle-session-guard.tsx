import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useIdleSessionGuard } from "@/hooks/use-idle-session-guard";

/**
 * يحمي جلسات المستخدمين المسجَّلين فقط: بعد دقيقتين بلا نشاط
 * (pointerdown/keydown/touchstart/scroll) يظهر هذا التحذير بمهلة ٣٠ ثانية،
 * وإن لم يُجب المستخدم يُسجَّل خروجه تلقائيًا. هذا تخفيف لبقاء جلسة مفتوحة
 * على جهاز مهجور فقط — الحماية الفعلية تبقى في Supabase Auth وRLS، ويُركَّب
 * هذا المكوّن حصرًا داخل شجرة `/_authenticated` فلا يظهر للزوار.
 *
 * العدّاد نص عادي بلا aria-live متعمَّدًا: عنوان التحذير ووصفه (المُعلَنان
 * مرة واحدة عبر دلالات alertdialog الافتراضية) كافيان، وتحديث الثانية تلو
 * الأخرى لا يُقحم قارئ الشاشة في تكرار غير مفيد.
 */
export function IdleSessionGuard() {
  const { open, remainingSeconds, continueSession, manualLogout } = useIdleSessionGuard();

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) continueSession();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>هل تريد الاستمرار في الجلسة؟</AlertDialogTitle>
          <AlertDialogDescription>سيتم تسجيل خروجك تلقائيًا لحماية حسابك.</AlertDialogDescription>
        </AlertDialogHeader>
        <p role="timer" className="text-sm font-semibold text-navy">
          {remainingSeconds} ثانية متبقية
        </p>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={continueSession}>متابعة الجلسة</AlertDialogCancel>
          <AlertDialogAction onClick={manualLogout}>تسجيل الخروج</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
