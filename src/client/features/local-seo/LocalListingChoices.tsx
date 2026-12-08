import { useLocale } from "@/client/lib/locale";
import { lazy, Suspense, useEffect, useRef } from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { ArrowLeftIcon, StarIcon } from "@phosphor-icons/react";
import { fmtInt, GlassDialog } from "@/client/components/optic";
import type { lookupLocalBusiness } from "@/serverFunctions/local-seo";

export type Listing = Awaited<ReturnType<typeof lookupLocalBusiness>>[number];

/** The Google Maps listings a lookup found, numbered like their map pins, to
 *  pick the user's own branch of a chain. */
export function LocalListingChoices({
  listings,
  selected,
  onSelectedChange,
}: {
  listings: Listing[];
  selected: number;
  onSelectedChange: (index: number) => void;
}) {
  const { t } = useLocale();
  const list = useRef<HTMLDivElement>(null);
  // A pin picked on the map brings its listing into view.
  useEffect(() => {
    list.current
      ?.querySelector(`[data-index="${selected}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  return (
    <RadioGroup
      ref={list}
      aria-label={t("Google Maps listings", "Google 地图商家信息")}
      value={selected}
      onValueChange={(value) => onSelectedChange(Number(value))}
      className="o-ls-listings"
    >
      {listings.map((listing, index) => (
        <Radio.Root
          key={listing.business.cid ?? listing.business.placeId ?? index}
          value={index}
          data-index={index}
          className="o-ls-listing"
        >
          <span className="o-ls-listing-n" aria-hidden>
            {index + 1}
          </span>
          <span className="o-ls-listing-main">
            <b>{listing.business.title}</b>
            <small>
              {listing.business.address ?? t("No public address", "无公开地址")}
            </small>
            {listing.rating != null || listing.category ? (
              <small className="o-ls-listing-meta">
                {listing.rating != null ? (
                  <span className="o-ls-rating-inline">
                    <StarIcon aria-hidden />
                    {listing.rating.toFixed(1)}
                    <span>({fmtInt(listing.reviews ?? 0)})</span>
                  </span>
                ) : null}
                {listing.category ? <span>{listing.category}</span> : null}
              </small>
            ) : null}
          </span>
        </Radio.Root>
      ))}
    </RadioGroup>
  );
}

const ListingMap = lazy(() => import("./LocalListingMap"));

export function LocalListingSelection({
  projectId,
  listings,
  selected,
  onClose,
  onReset,
  onSelect,
  onSelectedChange,
}: {
  projectId: string;
  listings: Listing[];
  selected: number;
  onClose: () => void;
  onReset: () => void;
  onSelect: (listing: Listing) => void;
  onSelectedChange: (index: number) => void;
}) {
  const { t } = useLocale();
  return (
    <GlassDialog
      className="o-area-local-seo"
      size="wide"
      title={t("Which listing is yours?", "哪条商家信息是你的？")}
      description={t(
        `${listings.length} Google Maps listings match.`,
        `找到 ${listings.length} 条匹配的 Google 地图商家信息。`,
      )}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="o-btn o-btn-quiet" onClick={onReset}>
            <ArrowLeftIcon aria-hidden />
            {t("Search again", "重新搜索")}
          </button>
          <button
            type="button"
            className="o-btn o-btn-primary"
            onClick={() => onSelect(listings[selected])}
          >
            {t("Use this listing", "使用此商家信息")}
          </button>
        </>
      }
    >
      <div className="o-ls-pick">
        <LocalListingChoices
          listings={listings}
          selected={selected}
          onSelectedChange={onSelectedChange}
        />
        <div className="o-ls-well o-ls-well-pick">
          <Suspense fallback={null}>
            <ListingMap
              projectId={projectId}
              listings={listings}
              selected={selected}
              onSelectedChange={onSelectedChange}
            />
          </Suspense>
        </div>
      </div>
    </GlassDialog>
  );
}
