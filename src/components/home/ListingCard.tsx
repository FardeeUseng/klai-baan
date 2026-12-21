"use client";

import Link from "next/link";
import {
  Star,
  Store,
  Phone,
  Check,
  Clock,
  MapPin,
  Wrench,
  Sparkles,
  BadgeCheck,
  ChevronRight,
  ShoppingCart,
  MessageCircle,
} from "lucide-react";

import type { QuickTagId, RankedListing } from "@/types/klaibaan";

import { CategoryIcon } from "@/components/home/CategoryIcon";
import { useKlaiBaan } from "@/components/providers/KlaiBaanProvider";

import { getAreaById, getCategoryById, getQuickTagLabel } from "@/lib/format";
import { getShopPath } from "@/lib/username";

interface ListingCardProps {
  ranked: RankedListing;
  layout?: "horizontal" | "vertical";
  onCardClick: () => void;
}

function getTopTags(
  baseTagCounts: Partial<Record<QuickTagId, number>>,
  limit: number,
): QuickTagId[] {
  return (
    Object.entries(baseTagCounts) as Array<[QuickTagId, number | undefined]>
  )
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
  const category = getCategoryById(listing.categoryId);
  const isMarket = listing.mode === "market";
  const detailHref = getShopPath(listing);
  const hasTagline =
    typeof listing.tagline === "string" && listing.tagline.trim().length > 0;

  let modeLabel = "บริการช่าง";
  let modeBadgeClass = "bg-[#0d9488]/90 text-white";
  let priceTextClass = "text-[#0f766e]";
  let titleHoverClass = "group-hover:text-[#0d9488]";
  let cardHoverClass =
    "hover:border-teal-300/90 hover:shadow-[0_20px_40px_-16px_rgba(15,118,110,0.35)]";
  let topAccentClass = "from-[#14b8a6] via-[#10b981] to-[#0f766e]";
  let primaryBtnClass =
    "bg-gradient-to-r from-[#14b8a6] to-[#0f766e] shadow-[0_6px_14px_-4px_rgba(13,148,136,0.55)]";
  if (isMarket) {
    modeLabel = "ตลาดชุมชน";
    modeBadgeClass = "bg-[#f97316]/90 text-white";
    priceTextClass = "text-[#ea580c]";
    titleHoverClass = "group-hover:text-[#ea580c]";
    cardHoverClass =
      "hover:border-orange-300/90 hover:shadow-[0_20px_40px_-16px_rgba(234,88,12,0.35)]";
    topAccentClass = "from-[#fbbf24] via-[#f97316] to-[#ea580c]";
    primaryBtnClass =
      "bg-gradient-to-r from-[#fb923c] to-[#ea580c] shadow-[0_6px_14px_-4px_rgba(234,88,12,0.55)]";
  }
  const topTags = getTopTags(listing.baseTagCounts, 2);

  let statusDotClass = "bg-slate-400";
  let statusPillClass = "bg-slate-100 text-slate-600 ring-1 ring-slate-200/80";
  let statusOverlayClass = "bg-slate-900/70 text-slate-100";
  if (listing.isAvailable) {
    statusDotClass = "bg-emerald-500";
    statusPillClass =
      "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80";
    statusOverlayClass = "bg-white/95 text-emerald-800 shadow-sm";
  }

  let compactAvailability = listing.availabilityLabel;
  if (listing.availabilityLabel.length > 22) {
    compactAvailability = `${listing.availabilityLabel.slice(0, 20)}...`;
  }

  const showInsightRow =
    Boolean(matchReason) || matchedArea || personalizedBoost >= 2.5;

  function handlePrimaryMarketClick() {
    onCardClick();
    addListingToCart(listing);
    openCheckout();
  }

  if (layout === "vertical") {
    return (
      <article
        className={`group kb-card relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 transition duration-300 hover:-translate-y-1 ${cardHoverClass}`}
      >
        {/* Image */}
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
            className="h-full w-full object-cover object-top transition duration-700 ease-out group-hover:scale-[1.06]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/5 to-slate-950/20" />

          {/* Top-left mode badge */}
          <span
            className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold shadow-sm ring-1 ring-white/25 backdrop-blur-md ${modeBadgeClass}`}
          >
            {isMarket && <Store className="h-3 w-3" />}
            {!isMarket && <Wrench className="h-3 w-3" />}
            <span>{modeLabel}</span>
          </span>

          {/* Top-right verified badge */}
          {listing.isVerified && (
            <span
              className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10.5px] font-bold text-emerald-700 shadow-sm backdrop-blur-md"
              title="ยืนยันตัวตนแล้ว"
            >
              <BadgeCheck className="h-3.5 w-3.5 fill-emerald-500 text-white" />
              <span>ยืนยันแล้ว</span>
            </span>
          )}

          {/* Bottom overlay: availability + rating */}
          <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
            <span
              title={listing.availabilityLabel}
              className={`inline-flex min-w-0 max-w-[70%] items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold backdrop-blur-md ${statusOverlayClass}`}
            >
              <span className="relative flex h-2 w-2 shrink-0">
                {listing.isAvailable && (
                  <span
                    className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${statusDotClass}`}
                  />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${statusDotClass}`}
                />
              </span>
              <span className="truncate">{listing.availabilityLabel}</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-950/55 px-2 py-1 text-[11px] font-bold text-white ring-1 ring-white/15 backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span>{displayRating.toFixed(1)}</span>
              <span className="font-medium text-white/70">
                ({displayReviewCount})
              </span>
            </span>
          </div>
        </Link>

        {/* Mode accent line */}
        <span
          aria-hidden="true"
          className={`h-[3px] w-full bg-gradient-to-r opacity-80 ${topAccentClass}`}
        />

        <div className="flex flex-1 flex-col p-4">
          <div className="flex-1">
            <Link
              href={detailHref}
              onClick={() => {
                onCardClick();
              }}
              className="block"
            >
              {/* Category + area eyebrow */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-[11px] font-bold ${category.bgClass} ${category.textClass}`}
                >
                  <CategoryIcon
                    iconKey={category.iconKey}
                    className="h-3 w-3 shrink-0"
                  />
                  <span className="truncate">{category.shortLabel}</span>
                </span>
                <span className="inline-flex min-w-0 items-center gap-1 text-[11.5px] font-semibold text-slate-500">
                  <MapPin className="h-3 w-3 shrink-0 text-[#0d9488]" />
                  <span className="truncate">{area.shortName}</span>
                </span>
              </div>

              <h3
                className={`mt-2 line-clamp-1 text-[15.5px] font-extrabold leading-snug text-slate-900 transition ${titleHoverClass}`}
              >
                {listing.name}
              </h3>

              {hasTagline && (
                <p className="mt-1 line-clamp-2 min-h-[2.5em] text-[12px] leading-[1.25rem] text-slate-500">
                  {listing.tagline}
                </p>
              )}
            </Link>

            {(topTags.length > 0 || showInsightRow) && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {topTags.map((tagId) => {
                  return (
                    <span
                      key={tagId}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 ring-1 ring-slate-200/80"
                    >
                      <Check
                        className="h-2.5 w-2.5 text-[#0d9488]"
                        strokeWidth={3}
                      />
                      <span>{getQuickTagLabel(tagId)}</span>
                    </span>
                  );
                })}
                {matchReason && (
                  <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800 ring-1 ring-amber-200/80">
                    {matchReason}
                  </span>
                )}
                {personalizedBoost >= 2.5 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 ring-1 ring-emerald-200/80">
                    <Sparkles className="h-2.5 w-2.5" />
                    <span>แนะนำตรงใจ</span>
                  </span>
                )}
                {matchedArea && personalizedBoost < 2.5 && (
                  <span className="inline-flex items-center rounded-full bg-teal-50 px-2 py-0.5 text-[10.5px] font-semibold text-teal-800 ring-1 ring-teal-200/80">
                    ใกล้พื้นที่คุณ
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Price row */}
          <div className="mt-3.5 flex items-end justify-between gap-2 rounded-2xl bg-slate-50/80 px-3 py-2 ring-1 ring-slate-100">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold text-slate-400">ราคา</p>
              <p
                className={`truncate text-[15px] font-extrabold leading-tight ${priceTextClass}`}
              >
                {listing.priceDisplay}
              </p>
            </div>
            {listing.responseTimeLabel && (
              <span className="inline-flex min-w-0 items-center gap-1 text-[10.5px] font-medium text-slate-500">
                <Clock className="h-3 w-3 shrink-0" />
                <span className="truncate">{listing.responseTimeLabel}</span>
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
            {isMarket && (
              <button
                type="button"
                onClick={() => {
                  handlePrimaryMarketClick();
                }}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-bold text-white transition hover:brightness-110 active:scale-[0.98] ${primaryBtnClass}`}
              >
                <ShoppingCart className="h-4 w-4" />
                <span>สั่งซื้อเลย</span>
              </button>
            )}
            {!isMarket && (
              <a
                href={`tel:${listing.phone}`}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-bold text-white transition hover:brightness-110 active:scale-[0.98] ${primaryBtnClass}`}
              >
                <Phone className="h-4 w-4" />
                <span>โทรเลย</span>
              </a>
            )}
            <a
              href={listing.lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#06c755]/30 bg-white px-3.5 text-[13px] font-bold text-[#05a847] transition hover:border-[#06c755]/60 hover:bg-[#06c755]/5 active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4 fill-[#06c755]/15 text-[#06c755]" />
              <span>LINE</span>
            </a>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group kb-card relative overflow-hidden rounded-2xl border border-slate-200/80 p-3 transition duration-300 ${cardHoverClass}`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-gradient-to-b ${topAccentClass}`}
      />
      <div className="flex gap-3">
        <Link
          href={detailHref}
          onClick={() => {
            onCardClick();
          }}
          className="relative h-[116px] w-[104px] shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-black/5"
        >
          <img
            src={listing.imageUrl}
            alt={listing.name}
            className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.05]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/60 to-transparent" />
          <span
            className={`absolute left-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full shadow-sm ring-1 ring-white/30 backdrop-blur-md ${modeBadgeClass}`}
          >
            {isMarket && <Store className="h-3 w-3" />}
            {!isMarket && <Wrench className="h-3 w-3" />}
          </span>
          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 text-[11px] font-bold text-white">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            <span>{displayRating.toFixed(1)}</span>
            <span className="font-medium text-white/75">
              ({displayReviewCount})
            </span>
          </span>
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
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex min-w-0 items-center gap-1 rounded-md px-1.5 py-[1px] text-[10px] font-bold ${category.bgClass} ${category.textClass}`}
                >
                  <CategoryIcon
                    iconKey={category.iconKey}
                    className="h-2.5 w-2.5 shrink-0"
                  />
                  <span className="truncate">{category.shortLabel}</span>
                </span>
                <span className="inline-flex min-w-0 items-center gap-0.5 text-[11px] font-medium text-slate-500">
                  <MapPin className="h-3 w-3 shrink-0 text-[#0d9488]" />
                  <span className="truncate">{area.shortName}</span>
                </span>
              </div>

              <div className="mt-1 flex items-center gap-1">
                <h3
                  className={`truncate text-[14.5px] font-extrabold leading-tight text-slate-900 transition ${titleHoverClass}`}
                >
                  {listing.name}
                </h3>
                {listing.isVerified && (
                  <BadgeCheck
                    aria-label="ยืนยันตัวตนแล้ว"
                    className="h-4 w-4 shrink-0 fill-emerald-500 text-white"
                  />
                )}
                <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span
                  className={`inline-flex min-w-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${statusPillClass}`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDotClass}`}
                  />
                  <span className="truncate">{compactAvailability}</span>
                </span>
                <span
                  className={`shrink-0 text-[13px] font-extrabold ${priceTextClass}`}
                >
                  {listing.priceDisplay}
                </span>
              </div>
            </Link>

            {topTags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {topTags.map((tagId) => {
                  return (
                    <span
                      key={tagId}
                      className="inline-flex items-center gap-0.5 rounded-full bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200/80"
                    >
                      <Check
                        className="h-2.5 w-2.5 text-[#0d9488]"
                        strokeWidth={3}
                      />
                      <span>{getQuickTagLabel(tagId)}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-2 grid grid-cols-[1fr_auto] gap-1.5">
            {isMarket && (
              <button
                type="button"
                onClick={() => {
                  handlePrimaryMarketClick();
                }}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold text-white transition hover:brightness-110 active:scale-[0.98] ${primaryBtnClass}`}
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                <span>สั่งซื้อ</span>
              </button>
            )}
            {!isMarket && (
              <a
                href={`tel:${listing.phone}`}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-bold text-white transition hover:brightness-110 active:scale-[0.98] ${primaryBtnClass}`}
              >
                <Phone className="h-3.5 w-3.5" />
                <span>โทรเลย</span>
              </a>
            )}
            <a
              href={listing.lineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl border border-[#06c755]/30 bg-white px-3 text-xs font-bold text-[#05a847] transition hover:bg-[#06c755]/5 active:scale-[0.98]"
            >
              <MessageCircle className="h-3.5 w-3.5 fill-[#06c755]/15 text-[#06c755]" />
              <span>LINE</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
