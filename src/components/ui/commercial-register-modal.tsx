import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const ZOOM_STEP = 0.5;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

/**
 * زر + نافذة منبثقة تعرض صورة السجل التجاري بحجم كامل مع تكبير/تصغير.
 * الصورة نفسها (public/images/commercial-register.jpg) تُرفع لاحقًا من
 * صاحب الموقع؛ هذا المكوّن لا يفترض سوى مسارها.
 */
export function CommercialRegisterModal() {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(MIN_ZOOM);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setZoom(MIN_ZOOM);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-foreground/70 transition-colors hover:text-primary-foreground"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden
        >
          <path
            d="M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zM13 3v6h6M9 13h6M9 17h6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        السجل التجاري
      </button>

      <DialogContent className="max-w-3xl gap-4 p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>السجل التجاري</DialogTitle>
          <DialogDescription>
            شهادة السجل التجاري الرسمية لشركة محمد عبدالرحمن العماج لحلول الأعمال — وزارة التجارة.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))}
            disabled={zoom <= MIN_ZOOM}
            aria-label="تصغير"
            className="grid h-9 w-9 place-items-center rounded-full border border-hairline text-navy transition-colors hover:border-primary hover:text-primary disabled:opacity-40"
          >
            −
          </button>
          <span className="w-12 text-center text-xs font-semibold tabular-nums text-muted-foreground">
            {Math.round((zoom / MIN_ZOOM) * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))}
            disabled={zoom >= MAX_ZOOM}
            aria-label="تكبير"
            className="grid h-9 w-9 place-items-center rounded-full border border-hairline text-navy transition-colors hover:border-primary hover:text-primary disabled:opacity-40"
          >
            +
          </button>
        </div>

        <div className="max-h-[70vh] overflow-auto rounded-xl border border-hairline bg-mist">
          <img
            src="/images/commercial-register.jpg"
            alt="شهادة السجل التجاري لشركة محمد عبدالرحمن العماج لحلول الأعمال — وزارة التجارة السعودية"
            loading="lazy"
            style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
            className={cn(
              "w-full transition-transform duration-200",
              zoom > MIN_ZOOM ? "cursor-move" : "cursor-zoom-in",
            )}
            onClick={() =>
              setZoom((z) => (z >= MAX_ZOOM ? MIN_ZOOM : Math.min(MAX_ZOOM, z + ZOOM_STEP)))
            }
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
