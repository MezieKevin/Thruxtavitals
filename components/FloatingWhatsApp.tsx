"use client";

import { useCallback, useState } from "react";
import { useModalOverlayOptional } from "@/components/ModalOverlayContext";
import { dismissForSession, isSessionDismissed } from "@/lib/dismissSession";

const DISMISS_KEY = "floating-whatsapp";

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden
      fill="currentColor"
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

export function FloatingWhatsApp({
  phone,
  waNumber,
  hours,
}: {
  phone: string;
  waNumber: string;
  hours: string;
  cms?: boolean;
}) {
  const overlay = useModalOverlayOptional();
  const [visible, setVisible] = useState(() => !isSessionDismissed(DISMISS_KEY));

  const dismiss = useCallback(() => {
    dismissForSession(DISMISS_KEY);
    setVisible(false);
  }, []);

  if (!visible || (overlay && overlay.openCount > 0)) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-[calc(7rem+env(safe-area-inset-bottom,0px))] left-3 z-[46] flex flex-col items-start gap-1 sm:bottom-[calc(8rem+env(safe-area-inset-bottom,0px))] sm:left-5">
      <div className="pointer-events-auto relative">
        <button
          type="button"
          onClick={dismiss}
          className="absolute -right-1.5 -top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black text-sm font-medium leading-none text-white shadow-md transition hover:bg-black/85"
          aria-label="Hide WhatsApp button"
        >
          ×
        </button>
        <a
          href={`https://wa.me/${waNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          title={`WhatsApp ${phone}. ${hours}`}
          className="flex flex-col items-center gap-1 rounded-2xl shadow-xl transition hover:scale-[1.03] hover:shadow-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
        >
          <span className="sr-only">
            Open WhatsApp {phone}. {hours}
          </span>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white sm:h-16 sm:w-16">
            <WhatsAppGlyph className="h-8 w-8 sm:h-9 sm:w-9" />
          </span>
          <span className="max-w-[7.5rem] rounded-lg bg-black/85 px-2 py-1 text-center text-[10px] font-semibold leading-tight text-white shadow-md sm:max-w-none sm:text-xs">
            <span className="block text-[#b8f5c4]">WhatsApp · 24/7</span>
            <span className="mt-0.5 block font-normal text-white/90">
              Call/text 9am–6pm
            </span>
          </span>
        </a>
      </div>
    </div>
  );
}
