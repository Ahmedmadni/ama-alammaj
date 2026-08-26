import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

/**
 * حوار تأكيد بسيط يطلب سببًا نصيًا — يُستخدم في رفض وحذف الطلبات.
 * يلتزم بأسلوب اللوحة الحالي (بطاقات مستديرة، ألوان الهوية، RTL).
 */
export function ReasonDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive,
  required = true,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  destructive?: boolean;
  required?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        aria-label="إغلاق"
        onClick={onCancel}
        className="absolute inset-0 bg-navy/40 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-md rounded-2xl border border-hairline bg-background p-5 shadow-lift"
      >
        <h2 className="text-base font-bold text-navy">{title}</h2>
        {description && (
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
        )}
        <label className="mt-4 block text-xs font-semibold text-navy">
          السبب{required ? "" : " (اختياري)"}
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={cn(field, "mt-1.5 resize-none font-normal")}
            placeholder="اكتب سببًا واضحًا يظهر في سجل الإجراءات."
          />
        </label>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-full border border-hairline px-5 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary disabled:opacity-60"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason.trim())}
            disabled={busy || (required && reason.trim() === "")}
            className={cn(
              "rounded-full px-6 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60",
              destructive
                ? "bg-destructive hover:bg-destructive/90"
                : "bg-primary hover:bg-secondary",
            )}
          >
            {busy ? "جارٍ التنفيذ…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
