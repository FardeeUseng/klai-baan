"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { weightedRandomRotateBanners } from "@/lib/ranking";
import type { BannerItem, CategoryId } from "@/types/klaibaan";

interface BannerSliderProps {
  banners: BannerItem[];
  onBannerCategorySelect: (categoryId: CategoryId) => void;
}

export function BannerSlider({
  banners,
  onBannerCategorySelect,
}: BannerSliderProps) {
  const router = useRouter();
  const [orderedBanners, setOrderedBanners] = useState<BannerItem[]>(() => {
    return banners.filter((banner) => {
      return banner.isActive;
    });
  });
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const rotated = weightedRandomRotateBanners(banners);
    setOrderedBanners(rotated);
    setCurrentIndex(0);
  }, [banners]);

  useEffect(() => {
    if (orderedBanners.length <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => {
        return (prev + 1) % orderedBanners.length;
      });
    }, 5200);

    return () => {
      window.clearInterval(timer);
    };
  }, [orderedBanners.length]);

  if (orderedBanners.length === 0) {
    return null;
  }

  const safeIndex = currentIndex % orderedBanners.length;
  const activeBanner = orderedBanners[safeIndex];

  function handlePrev() {
    setCurrentIndex((prev) => {
      return (prev - 1 + orderedBanners.length) % orderedBanners.length;
    });
  }

  function handleNext() {
    setCurrentIndex((prev) => {
      return (prev + 1) % orderedBanners.length;
    });
  }

  function handleBannerAction() {
    if (activeBanner.targetListingId) {
      let targetHref = `/service/${activeBanner.targetListingId}`;
      if (activeBanner.targetListingId.startsWith("market-")) {
        targetHref = `/market/${activeBanner.targetListingId}`;
      }
      router.push(targetHref);
      return;
    }
    if (activeBanner.targetCategoryId) {
      onBannerCategorySelect(activeBanner.targetCategoryId);
    }
  }

  return (
    <section aria-label="โปรโมชันและประชาสัมพันธ์ชุมชน" className="relative">
      <div className="group relative aspect-[16/8.6] w-full overflow-hidden rounded-2xl bg-slate-200 shadow-sm md:aspect-[16/6] lg:aspect-[16/5.3]">
        <img
          src={activeBanner.imageUrl}
          alt={activeBanner.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/25 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 p-3.5 text-white md:p-5 lg:p-6">
          <div className="mb-1 flex items-center gap-2 md:mb-1.5">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400" />
            <p className="line-clamp-1 text-[13.5px] font-extrabold leading-snug drop-shadow-sm md:text-lg lg:text-[21px]">
              {activeBanner.title}
            </p>
          </div>
          <p className="mb-2.5 hidden max-w-xl text-xs font-medium text-white/90 md:block lg:text-[13.5px]">
            {activeBanner.subtitle}
          </p>
          <div className="flex items-center justify-between gap-2 md:justify-start md:gap-2.5">
            <span className="inline-flex items-center rounded-full bg-amber-100/95 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 shadow-sm md:px-3 md:py-1 md:text-xs">
              {activeBanner.badgeText}
            </span>
            <button
              type="button"
              onClick={() => {
                handleBannerAction();
              }}
              className="inline-flex min-h-[30px] items-center rounded-full bg-[#f97316] px-4 py-1 text-xs font-bold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-95 md:min-h-[34px] md:px-5"
            >
              {activeBanner.ctaText}
            </button>
          </div>
        </div>

        {orderedBanners.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                handlePrev();
              }}
              aria-label="แบนเนอร์ก่อนหน้า"
              className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                handleNext();
              }}
              aria-label="แบนเนอร์ถัดไป"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition hover:bg-black/50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {orderedBanners.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-1.5">
          {orderedBanners.map((banner, index) => {
            const isCurrent = index === safeIndex;
            let dotClass =
              "h-1.5 w-1.5 rounded-full bg-slate-300 transition-all hover:bg-slate-400";
            if (isCurrent) {
              dotClass = "h-1.5 w-5 rounded-full bg-teal-700 transition-all";
            }
            return (
              <button
                key={banner.id}
                type="button"
                aria-label={`ดูแบนเนอร์ที่ ${index + 1}`}
                onClick={() => {
                  setCurrentIndex(index);
                }}
                className={dotClass}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
