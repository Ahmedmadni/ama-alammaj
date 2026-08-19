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
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
      >
        <img
          src="/commercial-register-icon.jpg"
          alt=""
          loading="lazy"
          aria-hidden
          className="h-5 w-5 shrink-0 rounded object-cover sm:h-6 sm:w-6"
        />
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
            src="/commercial-register.jpg"
            alt="السجل التجاري لشركة AMA BUSINESS SOLUTIONS"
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
