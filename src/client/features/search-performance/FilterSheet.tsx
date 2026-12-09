import { useLocale } from "@/client/lib/locale";
import { useId } from "react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import {
  GSC_BRANDED_CLASSIFICATIONS,
  type GscBrandedClassification,
} from "@/shared/gsc";
import {
  GSC_DEVICES,
  SEARCH_PERFORMANCE_TYPES,
  type SearchPerformanceDevice,
  type SearchPerformanceSearch,
  type SearchPerformanceType,
} from "@/types/schemas/search-performance";
import { countryName } from "./countries";
import { formatCount } from "./SearchPerformanceColumns";

export const TYPE_LABELS: Record<
  SearchPerformanceType,
  readonly [string, string]
> = {
  web: ["Web", "网页"],
  discover: ["Discover", "探索"],
  googleNews: ["Google News", "Google 新闻"],
};
export const DEVICE_LABELS: Record<
  SearchPerformanceDevice,
  readonly [string, string]
> = {
  DESKTOP: ["Desktop", "桌面端"],
  MOBILE: ["Mobile", "移动端"],
  TABLET: ["Tablet", "平板电脑"],
};
export const BRAND_LABELS: Record<
  GscBrandedClassification,
  readonly [string, string]
> = {
  BRANDED: ["Branded", "品牌相关"],
  NON_BRANDED: ["Non-branded", "非品牌相关"],
};

type Match = "contains" | "equals";

/** What the sheet edits. The report only changes when it is applied. */
export type FilterDraft = {
  type: SearchPerformanceType;
  device: SearchPerformanceDevice | "all";
  country: string;
  brand: GscBrandedClassification | "all";
  pageText: string;
  pageMatch: Match;
  queryText: string;
  queryMatch: Match;
};

export function draftFromSearch(search: SearchPerformanceSearch): FilterDraft {
  return {
    type: search.type ?? "web",
    device: search.device ?? "all",
    country: search.country ?? "",
    brand: search.brand ?? "all",
    pageText: search.pageText ?? "",
    pageMatch: search.pageMatch ?? "contains",
    queryText: search.queryText ?? "",
    queryMatch: search.queryMatch ?? "contains",
  };
}

/**
 * The URL update for a draft. Discover and Google News have no queries (so no
 * query filter or brand split), Google rejects a device filter on Discover,
 * and it can't combine the brand split with a query filter.
 */
export function searchFromDraft(
  draft: FilterDraft,
  previous: SearchPerformanceSearch,
): Partial<SearchPerformanceSearch> {
  const isWeb = draft.type === "web";
  const pageText = draft.pageText.trim();
  const queryText = isWeb ? draft.queryText.trim() : "";
  const typeChanged = draft.type !== (previous.type ?? "web");
  return {
    page: undefined,
    // Another search type has other tabs.
    ...(typeChanged ? { tab: undefined } : {}),
    type: isWeb ? undefined : draft.type,
    device:
      draft.type === "discover" || draft.device === "all"
        ? undefined
        : draft.device,
    country: draft.country || undefined,
    brand:
      isWeb && !queryText && draft.brand !== "all" ? draft.brand : undefined,
    pageText: pageText || undefined,
    pageMatch: pageText && draft.pageMatch === "equals" ? "equals" : undefined,
    queryText: queryText || undefined,
    queryMatch:
      queryText && draft.queryMatch === "equals" ? "equals" : undefined,
  };
}

/**
 * Every filter for the report, as a draft. It edits; the page applies it when
 * the sheet closes, so nothing reloads while you set several at once.
 */
export function FilterSheet({
  draft,
  onChange,
  countries,
  brandAvailable,
  onApply,
  onClearAll,
}: {
  draft: FilterDraft;
  onChange: (patch: Partial<FilterDraft>) => void;
  countries: { key: string; clicks: number }[];
  /** False where Google doesn't split this property's queries by brand. */
  brandAvailable: boolean;
  onApply: () => void;
  onClearAll: () => void;
}) {
  const { locale, t } = useLocale();
  const matchOptions: { value: Match; label: string }[] = [
    { value: "contains", label: t("Contains", "包含") },
    { value: "equals", label: t("Exactly", "完全匹配") },
  ];
  const id = useId();
  const isWeb = draft.type === "web";
  const hasQuery = draft.queryText.trim() !== "";
  const countryItems = [
    { value: "", label: t("All countries", "所有国家或地区") },
    ...(draft.country && !countries.some((row) => row.key === draft.country)
      ? [{ value: draft.country, label: countryName(draft.country, locale) }]
      : []),
    ...countries.map((row) => ({
      value: row.key,
      label: countryName(row.key, locale),
      clicks: row.clicks,
    })),
  ];
  const hasAny =
    draft.type !== "web" ||
    draft.device !== "all" ||
    draft.country !== "" ||
    draft.brand !== "all" ||
    draft.pageText.trim() !== "" ||
    draft.queryText.trim() !== "";

  return (
    <form
      className="sp-sheet"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="o-pop-h">
        <b>{t("Filter the report", "筛选报告")}</b>
        <span>{t("Applies when you close", "关闭后生效")}</span>
      </div>
      <div className="sp-sheet-body">
        <div className="sp-frow">
          <span className="sp-flabel">{t("Search type", "搜索类型")}</span>
          <Seg
            block
            label={t("Search type", "搜索类型")}
            value={draft.type}
            onChange={(type) => onChange({ type })}
            options={SEARCH_PERFORMANCE_TYPES.map((type) => ({
              value: type,
              label: t(...TYPE_LABELS[type]),
            }))}
          />
        </div>
        {draft.type === "discover" ? null : (
          <div className="sp-frow">
            <span className="sp-flabel">{t("Device", "设备")}</span>
            <Seg
              block
              label={t("Device", "设备")}
              value={draft.device}
              onChange={(device) => onChange({ device })}
              options={[
                { value: "all" as const, label: t("All", "全部") },
                ...GSC_DEVICES.map((device) => ({
                  value: device,
                  label: t(...DEVICE_LABELS[device]),
                })),
              ]}
            />
          </div>
        )}
        <div className="sp-frow">
          <span className="sp-flabel" id={`${id}-country`}>
            {t("Country", "国家或地区")}
          </span>
          <Select
            items={countryItems}
            value={draft.country}
            onValueChange={(next) => onChange({ country: next ?? "" })}
          >
            <SelectTrigger
              className="sp-select"
              aria-labelledby={`${id}-country`}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="o-area-search-performance sp-select-pop">
              {countryItems.map((item) => (
                <SelectItem key={item.value || "all"} value={item.value}>
                  <span className="sp-opt">
                    <span>{item.label}</span>
                    {"clicks" in item ? (
                      <span className="sp-opt-n">
                        {t(
                          `${formatCount(item.clicks)} clicks`,
                          `${formatCount(item.clicks)} 次点击`,
                        )}
                      </span>
                    ) : null}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {isWeb && (brandAvailable || draft.brand !== "all") ? (
          <div className="sp-frow">
            <span className="sp-flabel">{t("Queries", "查询词")}</span>
            <div className="sp-fcontrol">
              <Seg
                block
                label={t("Branded queries", "品牌相关查询")}
                value={hasQuery ? "all" : draft.brand}
                onChange={(brand) => onChange({ brand })}
                options={[
                  { value: "all" as const, label: t("All", "全部") },
                  ...GSC_BRANDED_CLASSIFICATIONS.map((brand) => ({
                    value: brand,
                    label: t(...BRAND_LABELS[brand]),
                    disabled: hasQuery,
                  })),
                ]}
              />
              {hasQuery ? (
                <p className="sp-fhint">
                  {t(
                    "Google can't split a query filter by brand, so this is off while the query filter below is set.",
                    "Google 无法对已筛选的查询进一步区分品牌词。设置下方查询筛选后，将停用此选项。",
                  )}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="sp-sheet-sep" />

        <div className="sp-frow">
          <span className="sp-flabel">{t("Page URL", "页面网址")}</span>
          <div className="sp-text-filter">
            <Seg
              label={t("Page URL match", "页面网址匹配方式")}
              value={draft.pageMatch}
              onChange={(pageMatch) => onChange({ pageMatch })}
              options={matchOptions}
            />
            <span className="o-field">
              <MagnifyingGlassIcon aria-hidden />
              <input
                value={draft.pageText}
                maxLength={4096}
                placeholder={t("/blog or a full URL", "/blog 或完整网址")}
                aria-label={t("Page URL filter", "页面网址筛选")}
                onChange={(event) => onChange({ pageText: event.target.value })}
              />
            </span>
          </div>
        </div>
        {isWeb ? (
          <div className="sp-frow">
            <span className="sp-flabel">{t("Query", "查询词")}</span>
            <div className="sp-text-filter">
              <Seg
                label={t("Query match", "查询词匹配方式")}
                value={draft.queryMatch}
                onChange={(queryMatch) => onChange({ queryMatch })}
                options={matchOptions}
              />
              <span className="o-field">
                <MagnifyingGlassIcon aria-hidden />
                <input
                  value={draft.queryText}
                  maxLength={4096}
                  placeholder={t("A word or a whole query", "单个词或完整查询")}
                  aria-label={t("Query filter", "查询词筛选")}
                  onChange={(event) =>
                    onChange({ queryText: event.target.value })
                  }
                />
              </span>
            </div>
          </div>
        ) : null}
        <p className="sp-fhint sp-fnote">
          {t(
            "Contains ignores case and matches anywhere, including a subfolder. Exactly compares the full URL or query, including case.",
            "「包含」不区分大小写，可以匹配任意位置，包括子目录。「完全匹配」会比较完整网址或查询，并区分大小写。",
          )}
        </p>
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={!hasAny}
          onClick={onClearAll}
        >
          {t("Clear all", "清除全部")}
        </button>
        <button type="submit" className="o-btn o-btn-primary o-sm">
          {t("Apply filters", "应用筛选")}
        </button>
      </div>
    </form>
  );
}
