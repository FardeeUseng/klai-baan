"use client";

import { MarketCheckoutScreen } from "@/components/market/MarketCheckoutScreen";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

export function CheckoutDialog() {
  const { isCheckoutOpen, closeCheckout } = useKlaiBaan();
  if (!isCheckoutOpen) {
    return null;
  }
  return <MarketCheckoutScreen variant="dialog" onClose={closeCheckout} />;
}
