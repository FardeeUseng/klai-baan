"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Check,
  MapPin,
  MessageCircle,
  Phone,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  Wrench,
} from "lucide-react";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";
import { getAreaById, getQuickTagLabel } from "@/lib/format";
import { getServiceShopPath } from "@/lib/username";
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
  let detailHref = getServiceShopPath(listing);
  let modeLabel = "บริการช่าง";
  let modeBadgeClass =
    "bg-[#0d9488]/90 text-white backdrop-blur-md";
  let priceTextClass = "text-[#0f766e]";
  if (isMarket) {
    detailHref = `/market/${listing.id}`;
    modeLabel = "ตลาดชุมชน";
    modeBadgeClass = "bg-[#f97316]/90 text-white backdrop-blur-md";
    priceTextClass = "text-[#ea580c]";
  }
  const topTags = getTopTags(listing.baseTagCounts, 2);

  let statusDotClass = "bg-slate-400";
  let statusPillClass =
    "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80";
  let statusOverlayClass = "bg-slate-900/75 text-slate-100 backdrop-blur-md";
  if (listing.isAvailable) {
    statusDotClass = "bg-emerald-500";
    statusPillClass =
      "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80";
    statusOverlayClass = "bg-white/95 text-emerald-800 backdrop-blur-md shadow-sm";
  }

  let compactAvailability = listing.availabilityLabel;
  if (listing.availabilityLabel.length > 22) {
    compactAvailability = `${listing.availabilityLabel.slice(0, 20)}...`;
  }

  if (layout === "vertical") {
    return (
      <article className="group kb-card flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 transition duration-300 hover:-translate-y-1 hover:border-teal-300/90 hover:shadow-[0_16px_38px_rgba(15,118,110,0.12)]">
        <Link
          href={detailHref}
          onClick={() => {
            onCardClick();
          }}
          className="relative block aspect-[4/2.9] w-full overflow-hidden bg-slate-100"
        >
          <img
            src={listing.imageUrl}
            alt={listing.name}
            className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.04]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/55 via-slate-950/15 to-transparent" />

          {/* Top-left mode badge */}
          <span
            className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shadow-sm ${modeBadgeClass}`}
          >
            {isMarket && <Store className="h-3 w-3" />}
            {!isMarket && <Wrench className="h-3 w-3" />}
            <span>{modeLabel}</span>
          </span>

          {/* Top-right verified badge */}
          {listing.isVerified && (
            <span
              className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700 shadow-sm backdrop-blur-md"
              title="ยืนยันตัวตนแล้ว"
            >
              <BadgeCheck className="h-3.5 w-3.5 fill-emerald-100" />
              <span>ยืนยันแล้ว</span>
            </span>
          )}

          {/* Bottom-left availability pill on image for uniform card body height */}
          <span
            title={listing.availabilityLabel}
            className={`absolute bottom-2.5 left-3 inline-flex max-w-[calc(100%-24px)] items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${statusOverlayClass}`}
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${statusDotClass}`} />
            <span className="truncate">{listing.availabilityLabel}</span>
          </span>
        </Link>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex-1">
            <Link
              href={detailHref}
              onClick={() => {
                onCardClick();
              }}
              className="block"
            >
              <h3 className="line-clamp-1 text-[15.5px] font-extrabold leading-snug text-slate-900 transition group-hover:text-[#0d9488]">
                {listing.name}
              </h3>

              <div className="mt-2 flex items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 ring-1 ring-amber-200/70">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span className="font-extrabold text-slate-900">
                    {displayRating.toFixed(1)}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    ({displayReviewCount})
                  </span>
                </span>

                <span className="inline-flex min-w-0 items-center gap-1 text-[12px] font-medium text-slate-500">
                  <MapPin className="h-3 w-3 shrink-0 text-[#0d9488]" />
                  <span className="truncate">{area.shortName}</span>
                </span>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <p className={`text-[14px] font-extrabold ${priceTextClass}`}>
                  {listing.priceDisplay}
                </p>
              </div>
            </Link>

            {topTags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {topTags.map((tagId) => {
                  return (
                    <span
                      key={tagId}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200/80 bg-[#ecfdf5] px-2 py-0.5 text-[10.5px] font-semibold text-teal-800"
                    >
                      <Check className="h-2.5 w-2.5 text-[#0d9488]" strokeWidth={2.5} />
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

          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
            {isMarket && (
              <button
                type="button"
                onClick={() => {
                  onCardClick();
                  addListingToCart(listing);
                  openCheckout();
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-3 text-[12.5px] font-bold text-white shadow-[0_4px_12px_rgba(249,115,22,0.24)] transition hover:brightness-105 active:scale-[0.98]"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>สั่งซื้อ</span>
              </button>
            )}
            {!isMarket && (
              <a
                href={`tel:${listing.phone}`}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-3 text-[12.5px] font-bold text-white shadow-[0_4px_12px_rgba(13,148,136,0.24)] transition hover:brightness-105 active:scale-[0.98]"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>โทรเลย</span>
              </a>
            )}
            <a
              href={listing.lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200/90 bg-[#ecfdf5] px-3 text-[12.5px] font-bold text-[#059669] transition hover:bg-emerald-100 active:scale-[0.98]"
            >
              <MessageCircle className="h-3.5 w-3.5 fill-[#06c755]/20 text-[#06c755]" />
              <span>ทัก LINE</span>
            </a>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="kb-card overflow-hidden rounded-2xl border border-slate-200/80 p-3.5 transition hover:border-teal-200 hover:shadow-[0_10px_26px_rgba(15,118,110,0.09)]">
      <div className="flex gap-3.5">
        <Link
          href={detailHref}
          onClick={() => {
            onCardClick();
          }}
          className="relative h-[108px] w-[108px] shrink-0 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-black/5"
        >
          <img
            src={listing.imageUrl}
            alt={listing.name}
            className="h-full w-full object-cover object-top"
          />
          <span
            className={`absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold shadow-xs ${modeBadgeClass}`}
          >
            {isMarket && <Store className="h-2.5 w-2.5" />}
            {!isMarket && <Wrench className="h-2.5 w-2.5" />}
          </span>
          {listing.isVerified && (
            <span
              className="absolute bottom-1.5 right-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm"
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
              <div className="flex items-start justify-between gap-2">
                <h3 className="truncate text-[14.5px] font-extrabold leading-tight text-slate-900 hover:text-[#0d9488]">
                  {listing.name}
                </h3>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-slate-800 ring-1 ring-amber-200/70">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span>{displayRating.toFixed(1)}</span>
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
                <span
                  className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${statusPillClass}`}
                >
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDotClass}`} />
                  <span className="truncate">{compactAvailability}</span>
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex min-w-0 items-center gap-1 text-slate-500">
                  <MapPin className="h-3 w-3 shrink-0 text-[#0d9488]" />
                  <span className="truncate">{area.shortName}</span>
                </span>
                <span className={`shrink-0 font-extrabold ${priceTextClass}`}>
                  {listing.priceDisplay}
                </span>
              </div>
            </Link>

            {topTags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {topTags.slice(0, 2).map((tagId) => {
                  return (
                    <span
                      key={tagId}
                      className="inline-flex items-center gap-0.5 rounded-md bg-[#ecfdf5] px-1.5 py-0.5 text-[10px] font-semibold text-teal-800"
                    >
                      <Check className="h-2.5 w-2.5 text-[#0d9488]" />
                      <span>{getQuickTagLabel(tagId)}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {isMarket && (
              <button
                type="button"
                onClick={() => {
                  onCardClick();
                  addListingToCart(listing);
                  openCheckout();
                }}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#f97316] to-[#ea580c] px-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105 active:scale-[0.98]"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>สั่งซื้อ</span>
              </button>
            )}
            {!isMarket && (
              <a
                href={`tel:${listing.phone}`}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#0d9488] to-[#0f766e] px-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105 active:scale-[0.98]"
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
