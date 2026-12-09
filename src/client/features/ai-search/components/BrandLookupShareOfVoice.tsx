import { useLocale } from "@/client/lib/locale";
import { cssVars, fmtInt } from "@/client/components/optic";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import type { BrandLookupResult } from "@/types/schemas/ai-search";
import { DomainLevelBadge } from "./DomainLevelBadge";

type ShareOfVoice = NonNullable<BrandLookupResult["shareOfVoice"]>;

/** A share as a whole percent; a sliver above zero reads "<1%", not "0%". */
export function sharePercent(pct: number) {
  return pct > 0 && pct < 0.5 ? "<1%" : `${Math.round(pct)}%`;
}

/**
 * Competitor Share of Voice. The server sorts entries by mentions and flags the
 * target; this only renders. Bars are scaled to the leader (each row shows its
 * exact share), so a dominant competitor reads as a full bar and small shares
 * stay visible.
 */
export function BrandLookupShareOfVoice({
  shareOfVoice,
  isDomainLevel,
}: {
  shareOfVoice: ShareOfVoice;
  /** True under a URL scope: Share of Voice always compares whole domains. */
  isDomainLevel: boolean;
}) {
  const { t } = useLocale();
  const maxPct = Math.max(
    0,
    ...shareOfVoice.entries.map((entry) => entry.sharePct ?? 0),
  );
  return (
    <>
      <div className="o-sub-head">
        <h3 className="o-sub-title">{t("Share of voice", "提及份额")}</h3>
        {isDomainLevel ? (
          <DomainLevelBadge
            tooltip={t(
              "Share of voice compares whole domains. It isn't narrowed to the page or folder you searched.",
              "提及份额按整个域名对比。",
            )}
          />
        ) : null}
      </div>
      <ol className="bl-sov">
        {shareOfVoice.entries.map((entry, index) => {
          const hasData = entry.mentions != null && entry.sharePct != null;
          const width =
            hasData && maxPct > 0 ? ((entry.sharePct ?? 0) / maxPct) * 100 : 0;
          return (
            <li key={entry.label} data-you={entry.isTarget ? "" : undefined}>
              <span className="bl-sov-rank o-tnum">{index + 1}</span>
              <span className="bl-sov-main">
                <span className="bl-sov-top">
                  <span className="bl-sov-name" title={entry.label}>
                    {entry.label}
                  </span>
                  {entry.isTarget ? (
                    <span className="bl-you">{t("You", "你的品牌")}</span>
                  ) : null}
                  <span className="bl-sov-mentions o-tnum">
                    {/* Null mentions mean no data: a dash, not zero. */}
                    {entry.mentions == null ? "–" : fmtInt(entry.mentions)}
                  </span>
                </span>
                <span
                  className="bl-sov-track"
                  role="img"
                  aria-label={`${entry.label}: ${hasData ? sharePercent(entry.sharePct ?? 0) : t("no data", "暂无数据")}`}
                >
                  <i style={cssVars({ "--w": `${width}%` })} />
                </span>
              </span>
              <span className="bl-sov-pct o-tnum">
                {hasData ? sharePercent(entry.sharePct ?? 0) : "–"}
              </span>
            </li>
          );
        })}
      </ol>
      {/* Names only the platforms actually summed: when one platform's
          comparison failed, the leaderboard must not claim both. */}
      <p className="bl-side-foot">
        {t(
          `Share of mentions on ${shareOfVoice.platforms.map(formatPlatformLabel).join(" and ")}`,
          `在 ${shareOfVoice.platforms.map(formatPlatformLabel).join(" 和 ")} 上的提及份额`,
        )}
      </p>
    </>
  );
}
