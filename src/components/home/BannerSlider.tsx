"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import type { BannerItem, CategoryId } from "@/types/klaibaan";

import { weightedRandomRotateBanners } from "@/lib/ranking";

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
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const rotated = weightedRandomRotateBanners(banners);
    setOrderedBanners(rotated);
    setCurrentIndex(0);
  }, [banners]);

  useEffect(() => {
    if (orderedBanners.length <= 1 || isPaused) {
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
  }, [orderedBanners.length, isPaused]);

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
    <section
      aria-label="โปรโมชันและประชาสัมพันธ์ชุมชน"
      onMouseEnter={() => {
        setIsPaused(true);
      }}
      onMouseLeave={() => {
        setIsPaused(false);
      }}
      className="relative"
    >
      <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-3xl bg-slate-200 shadow-[0_12px_34px_rgba(15,23,42,0.12)] ring-1 ring-black/5 sm:aspect-[16/7.2] md:aspect-[16/6.1] lg:aspect-[16/5.4]">
        <img
          src={activeBanner.imageUrl}
          alt={activeBanner.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/38 to-transparent" />
        <div className="absolute inset-0 bg-[linear-gradient(95deg,rgba(15,23,42,0.58)_0%,rgba(15,23,42,0.18)_55%,transparent_100%)]" />

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 text-white md:p-6">
          <div className="min-w-0 max-w-2xl">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-900 shadow-sm backdrop-blur-sm md:px-3 md:py-1 md:text-[11.5px]">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                <span>{activeBanner.badgeText}</span>
              </span>
            </div>

            <p className="line-clamp-2 text-[15px] font-extrabold leading-snug tracking-tight drop-shadow md:line-clamp-1 md:text-[20px] lg:text-[22px]">
              {activeBanner.title}
            </p>
            <p className="mt-1 hidden max-w-xl text-xs font-medium leading-relaxed text-white/90 md:block lg:text-[13.5px]">
              {activeBanner.subtitle}
            </p>

            <div className="mt-3 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  handleBannerAction();
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#f97316] to-[#ea580c] px-4 py-1.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(249,115,22,0.38)] transition hover:brightness-105 active:scale-95 md:min-h-[38px] md:px-5 md:text-[13px]"
              >
                <span>{activeBanner.ctaText}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {orderedBanners.length > 1 && (
            <div className="hidden shrink-0 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1.5 backdrop-blur-md md:flex">
              {orderedBanners.map((banner, index) => {
                const isCurrent = index === safeIndex;
                let dotClass =
                  "h-1.5 w-1.5 rounded-full bg-white/50 transition-all hover:bg-white/80";
                if (isCurrent) {
                  dotClass = "h-1.5 w-6 rounded-full bg-white transition-all";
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
        </div>

        {orderedBanners.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                handlePrev();
              }}
              aria-label="แบนเนอร์ก่อนหน้า"
              className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/55 md:h-9 md:w-9 md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                handleNext();
              }}
              aria-label="แบนเนอร์ถัดไป"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/55 md:h-9 md:w-9 md:opacity-0 md:group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {orderedBanners.length > 1 && (
        <div className="mt-2.5 flex items-center justify-center gap-1.5 md:hidden">
          {orderedBanners.map((banner, index) => {
            const isCurrent = index === safeIndex;
            let dotClass =
              "h-1.5 w-1.5 rounded-full bg-slate-300 transition-all hover:bg-slate-400";
            if (isCurrent) {
              dotClass = "h-1.5 w-5 rounded-full bg-[#0d9488] transition-all";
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
