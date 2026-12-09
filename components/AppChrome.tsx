"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { FloatingCtaBar } from "@/components/FloatingCtaBar";
import { FloatingPromoGifGate } from "@/components/FloatingPromoGifGate";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { ModalOverlayProvider } from "@/components/ModalOverlayContext";
import { RecentOrderPulse } from "@/components/RecentOrderPulse";

function ShopFloats({
  floatingBar,
  promoLink,
  promoOffer,
  promoCta,
  phone,
  waNumber,
  hours,
  cms,
}: {
  floatingBar: string;
  promoLink: string;
  promoOffer: string;
  promoCta: string;
  phone: string;
  waNumber: string;
  hours: string;
  cms: boolean;
}) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <>
      <FloatingPromoGifGate />
      <FloatingWhatsApp phone={phone} waNumber={waNumber} hours={hours} cms={cms} />
      <FloatingCtaBar message={floatingBar} promoLink={promoLink} promoOffer={promoOffer} promoCta={promoCta} cms={cms} />
      <RecentOrderPulse />
    </>
  );
}

export function AppChrome({
  children,
  floatingBar,
  promoLink,
  promoOffer,
  promoCta,
  phone,
  waNumber,
  hours,
  cms,
}: {
  children: ReactNode;
  floatingBar: string;
  promoLink: string;
  promoOffer: string;
  promoCta: string;
  phone: string;
  waNumber: string;
  hours: string;
  cms: boolean;
}) {
  return (
    <ModalOverlayProvider>
      {children}
      <ShopFloats
        floatingBar={floatingBar}
        promoLink={promoLink}
        promoOffer={promoOffer}
        promoCta={promoCta}
        phone={phone}
        waNumber={waNumber}
        hours={hours}
        cms={cms}
      />
    </ModalOverlayProvider>
  );
}
