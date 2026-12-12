/** Thruxta ships nationwide; pay-on-delivery is Lagos-only. */

export function isLagosState(state: string): boolean {
  return state.trim().toLowerCase() === "lagos";
}

export function paymentTermsCopy(state: string): {
  payOnDelivery: boolean;
  shortLabel: string;
  customerNote: string;
  shopNote: string;
  agreementLabel: string;
} {
  if (isLagosState(state)) {
    return {
      payOnDelivery: true,
      shortLabel: "Pay on delivery",
      customerNote:
        "Payment is collected on delivery (cash or bank transfer).",
      shopNote: "Pay on delivery (Lagos)",
      agreementLabel:
        "I confirm these products and quantities — bill me on delivery.",
    };
  }

  return {
    payOnDelivery: false,
    shortLabel: "Payment arranged before delivery",
    customerNote:
      "We do not accept pay on delivery outside Lagos. Our team will contact you — you may be asked to pay before or when the order is dispatched.",
    shopNote: "Outside Lagos — not pay on delivery; arrange payment with customer",
    agreementLabel:
      "I understand pay on delivery is not available outside Lagos, and I may be asked to pay later before my order is sent.",
  };
}
