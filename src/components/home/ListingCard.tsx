"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Check,
  MessageCircle,
  Phone,
  ShoppingCart,
  Sparkles,
  Star,
} from "lucide-react";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { getAreaById, getQuickTagLabel } from "@/lib/format";
import type { QuickTagId, RankedListing } from "@/types/klaibaan";

interface ListingCardProps {
  ranked: RankedListing;
  layout?: "horizontal" | "vertical";
  onCardClick: () => void;
}

function getTopTags(
  baseTagCounts: Partial<Record<QuickTagId, number>>,
  limit: number
): QuickTagId[] {
  return (Object.entries(baseTagCounts) as Array<[QuickTagId, number | undefined]>)
    .filter((entry) => {
      return typeof entry[1] === "number" && entry[1] > 0;
    })
    .toSorted((a, b) => {
      return (b[1] ?? 0) - (a[1] ?? 0);
    })
    .slice(0, limit)
    .map((entry) => {
      return entry[0];
    });
}

export function ListingCard({
  ranked,
  layout = "horizontal",
  onCardClick,
}: ListingCardProps) {
  const {
    listing,
    displayRating,
    displayReviewCount,
    matchedArea,
    personalizedBoost,
    matchReason,
  } = ranked;

  const { addListingToCart, openCheckout } = useKlaiBaan();
  const area = getAreaById(listing.areaId);
  const isMarket = listing.mode === "market";
  let detailHref = `/service/${listing.id}`;
  if (isMarket) {
    detailHref = `/market/${listing.id}`;
  }
  const topTags = getTopTags(listing.baseTagCounts, 2);

  let statusDotClass = "bg-slate-400";
  let statusTextClass = "text-slate-600";
  if (listing.isAvailable) {
    statusDotClass = "bg-emerald-500";
    statusTextClass = "text-emerald-700";
  }

  if (layout === "vertical") {
    return (
      <article className="kb-card flex h-full flex-col overflow-hidden rounded-2xl transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
        <Link
          href={detailHref}
          onClick={() => {
            onCardClick();
          }}
          className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100"
        >
          <img
            src={listing.imageUrl}
            alt={listing.name}
            className="h-full w-full object-cover object-top transition duration-500 hover:scale-[1.03]"
          />
          {listing.isVerified && (
            <span
              className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 shadow-sm"
              title="ยืนยันตัวตนแล้ว"
            >
              <BadgeCheck className="h-3.5 w-3.5 fill-emerald-100" />
              <span>ยืนยันแล้ว</span>
            </span>
          )}
        </Link>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <Link
              href={detailHref}
              onClick={() => {
                onCardClick();
              }}
              className="block"
            >
              <h3 className="line-clamp-1 text-[16px] font-extrabold leading-snug text-slate-900 hover:text-[#0d9488]">
                {listing.name}
              </h3>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px]">
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-slate-800">
                    {displayRating.toFixed(1)}
                  </span>
                  <span className="text-slate-500">
                    ({displayReviewCount} รีวิว)
                  </span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${statusTextClass}`}
                >
                  <span className={`h-2 w-2 rounded-full ${statusDotClass}`} />
                  <span>{listing.availabilityLabel}</span>
                </span>
              </div>

              <p className="mt-1 text-[13px] text-slate-600">
                <span>{area.shortName}</span>
                <span className="mx-1.5 text-slate-300">•</span>
                <span className="font-semibold text-slate-800">
                  {listing.priceDisplay}
                </span>
              </p>
            </Link>

            {topTags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {topTags.map((tagId) => {
                  return (
                    <span
                      key={tagId}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200/80 bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-semibold text-teal-800"
                    >
                      <Check className="h-3 w-3 text-[#0d9488]" strokeWidth={2.5} />
                      <span>{getQuickTagLabel(tagId)}</span>
                    </span>
                  );
                })}
              </div>
            )}

            {(matchReason || matchedArea || personalizedBoost >= 2.5) && (
              <div className="mt-2 flex flex-wrap items-center gap-1">
                {matchReason && (
                  <span className="inline-flex items-center rounded-md bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-800">
                    {matchReason}
                  </span>
                )}
                {personalizedBoost >= 2.5 && (
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>แนะนำตรงใจ</span>
                  </span>
                )}
                {matchedArea && personalizedBoost < 2.5 && (
                  <span className="inline-flex items-center rounded-md bg-teal-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-teal-800">
                    ใกล้พื้นที่คุณ
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {isMarket && (
              <button
                type="button"
                onClick={() => {
                  onCardClick();
                  addListingToCart(listing);
                  openCheckout();
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#f97316] px-3 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98]"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>สั่งซื้อ</span>
              </button>
            )}
            {!isMarket && (
              <a
                href={`tel:${listing.phone}`}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] px-3 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.98]"
              >
                <Phone className="h-4 w-4" />
                <span>โทรเลย</span>
              </a>
            )}
            <a
              href={listing.lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-[#ecfdf5] px-3 text-[13px] font-bold text-[#059669] transition hover:bg-emerald-100 active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4 fill-[#06c755]/20 text-[#06c755]" />
              <span>ทัก LINE</span>
            </a>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="kb-card overflow-hidden rounded-2xl p-3 transition hover:border-teal-200 hover:shadow-md">
      <div className="flex gap-3">
        <Link
          href={detailHref}
          onClick={() => {
            onCardClick();
          }}
          className="relative h-[98px] w-[98px] shrink-0 overflow-hidden rounded-xl bg-slate-100"
        >
          <img
            src={listing.imageUrl}
            alt={listing.name}
            className="h-full w-full object-cover object-top"
          />
          {listing.isVerified && (
            <span
              className="absolute bottom-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm"
              title="ยืนยันตัวตนแล้ว"
            >
              <BadgeCheck className="h-3.5 w-3.5 fill-emerald-100" />
            </span>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <Link
              href={detailHref}
              onClick={() => {
                onCardClick();
              }}
              className="block"
            >
              <h3 className="truncate text-[14.5px] font-extrabold leading-tight text-slate-900 hover:text-[#0d9488]">
                {listing.name}
              </h3>

              <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px]">
                <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{displayRating.toFixed(1)}</span>
                  <span className="font-normal text-slate-500">
                    ({displayReviewCount})
                  </span>
                </span>
                <span className="text-slate-300">•</span>
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${statusTextClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${statusDotClass}`} />
                  <span>{listing.availabilityLabel}</span>
                </span>
              </div>

              <p className="mt-0.5 truncate text-[12px] text-slate-600">
                <span>{area.shortName}</span>
                <span className="mx-1 text-slate-300">•</span>
                <span className="font-semibold text-slate-800">
                  {listing.priceDisplay}
                </span>
              </p>
            </Link>

            {topTags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {topTags.slice(0, 2).map((tagId) => {
                  return (
                    <span
                      key={tagId}
                      className="inline-flex items-center gap-0.5 rounded bg-[#ecfdf5] px-1.5 py-0.5 text-[10px] font-semibold text-teal-800"
                    >
                      <Check className="h-2.5 w-2.5 text-[#0d9488]" />
                      <span>{getQuickTagLabel(tagId)}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {isMarket && (
              <button
                type="button"
                onClick={() => {
                  onCardClick();
                  addListingToCart(listing);
                  openCheckout();
                }}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#f97316] px-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#ea580c] active:scale-[0.98]"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>สั่งซื้อ</span>
              </button>
            )}
            {!isMarket && (
              <a
                href={`tel:${listing.phone}`}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#0d9488] px-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0f766e] active:scale-[0.98]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>โทรเลย</span>
              </a>
            )}
            <a
              href={listing.lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-[#ecfdf5] px-2 text-xs font-bold text-[#059669] transition hover:bg-emerald-100 active:scale-[0.98]"
            >
              <MessageCircle className="h-3.5 w-3.5 fill-[#06c755]/20 text-[#06c755]" />
              <span>ทัก LINE</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
