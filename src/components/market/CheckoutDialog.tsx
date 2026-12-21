"use client";

import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { MarketCheckoutScreen } from "@/components/market/MarketCheckoutScreen";

export function CheckoutDialog() {
  const { isCheckoutOpen, closeCheckout } = useKlaiBaan();

  if (!isCheckoutOpen) {
    return null;
  }

  return <MarketCheckoutScreen variant="dialog" onClose={closeCheckout} />;
}
