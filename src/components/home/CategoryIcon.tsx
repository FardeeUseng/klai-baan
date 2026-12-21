import {
  Zap,
  Gift,
  Truck,
  Apple,
  Sprout,
  AirVent,
  Droplets,
  Utensils,
} from "lucide-react";

import type { CategoryId } from "@/types/klaibaan";

interface CategoryIconProps {
  iconKey: CategoryId;
  className?: string;
}

export function CategoryIcon({
  iconKey,
  className = "h-5 w-5",
}: CategoryIconProps) {
  switch (iconKey) {
    case "electrician":
      return <Zap className={className} strokeWidth={2.2} />;
    case "ac":
      return <AirVent className={className} strokeWidth={2.1} />;
    case "plumber":
      return <Droplets className={className} strokeWidth={2.2} />;
    case "garden":
      return <Sprout className={className} strokeWidth={2.2} />;
    case "transport":
      return <Truck className={className} strokeWidth={2.1} />;
    case "food":
      return <Utensils className={className} strokeWidth={2.1} />;
    case "produce":
      return <Apple className={className} strokeWidth={2.1} />;
    case "otop":
      return <Gift className={className} strokeWidth={2.1} />;
  }
}
