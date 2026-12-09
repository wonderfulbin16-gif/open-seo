import { useLocale } from "@/client/lib/locale";
import { useMemo } from "react";
import { MinusIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import {
  fmtCompact,
  fmtInt,
  RangeFilter,
  Spinner,
} from "@/client/components/optic";
import type { SavedKeywordRow } from "@/types/keywords";
import {
  activeGroups,
  compileSavedKeywordsFilters,
  EMPTY_SAVED_KEYWORDS_FILTERS,
  matchesSavedKeywordFilters,
  type SavedKeywordsFilterValues,
} from "./savedKeywordsFilterTypes";

const VOLUME_STOPS = [
  0, 10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000, 500000, 1000000,
];
const CPC_STOPS = [0, 0.25, 0.5, 1, 2, 3, 5, 8, 12, 20, 35, 50];
const KD_STOPS = Array.from({ length: 21 }, (_, index) => index * 5);

/**
 * The filter sheet's body. It edits a draft; the apply button counts what the
 * draft would show among `rows` (every saved keyword in the chosen tags).
 */
export function SavedKeywordsFilterPanel({
  rows,
  values,
  onChange,
  onApply,
}: {
  /** Undefined while every saved keyword is still loading. */
  rows: SavedKeywordRow[] | undefined;
  values: SavedKeywordsFilterValues;
  onChange: (patch: Partial<SavedKeywordsFilterValues>) => void;
  onApply: () => void;
}) {
  const { t } = useLocale();
  const shown = useMemo(() => {
    if (!rows) return null;
    const filters = compileSavedKeywordsFilters(values);
    return rows.filter((row) => matchesSavedKeywordFilters(row, filters, []))
      .length;
  }, [rows, values]);
  const loaded = rows ?? [];
  const hasAny = activeGroups(values).length > 0;
  const words = [values.include, values.exclude]
    .flatMap((value) => value.split(/[,+]/))
    .filter((term) => term.trim() !== "").length;

  return (
    <>
      <div className="o-pop-h">
        <b>{t("Filter saved keywords", "筛选已保存的关键词")}</b>
        <span>{t("Applies when you close", "关闭后生效")}</span>
      </div>
      <div className="o-filter-body">
        <div className="o-fgroup">
          <div className="o-fgroup-h">
            <b>{t("Words", "词语")}</b>
            <span className="o-hint o-tnum">
              {words === 0
                ? t("Any", "不限")
                : words === 1
                  ? t("1 word", "1 个词")
                  : `${words} words`}
            </span>
            {words > 0 ? (
              <button
                type="button"
                onClick={() => onChange({ include: "", exclude: "" })}
              >
                {t("Clear", "清除")}
              </button>
            ) : null}
          </div>
          <div className="o-terms">
            <label>
              <span>{t("Include", "包含")}</span>
              <span className="o-field">
                <MagnifyingGlassIcon aria-hidden />
                <input
                  value={values.include}
                  placeholder="audit, checker"
                  aria-label={t(
                    "Include words, separated by commas",
                    "输入要包含的词，用逗号分隔",
                  )}
                  onChange={(event) =>
                    onChange({ include: event.target.value })
                  }
                />
              </span>
            </label>
            <label>
              <span>{t("Exclude", "排除")}</span>
              <span className="o-field">
                <MinusIcon aria-hidden />
                <input
                  value={values.exclude}
                  placeholder="jobs, free"
                  aria-label={t(
                    "Exclude words, separated by commas",
                    "输入要排除的词，用逗号分隔",
                  )}
                  onChange={(event) =>
                    onChange({ exclude: event.target.value })
                  }
                />
              </span>
            </label>
          </div>
        </div>
        <RangeFilter
          title={t("Search volume", "搜索量")}
          stops={VOLUME_STOPS}
          openEnded
          data={loaded.map((row) => row.searchVolume)}
          min={values.minVol}
          max={values.maxVol}
          format={(n) => fmtCompact(n)}
          onChange={(min, max) => onChange({ minVol: min, maxVol: max })}
          presets={[
            { label: t("Under 1K", "低于 1,000"), min: "", max: "999" },
            { label: "100+", min: "100", max: "" },
            { label: "1K+", min: "1000", max: "" },
            { label: "10K+", min: "10000", max: "" },
          ]}
        />
        <RangeFilter
          title={t("Keyword difficulty", "关键词难度")}
          stops={KD_STOPS}
          data={loaded.map((row) => row.keywordDifficulty)}
          min={values.minKd}
          max={values.maxKd}
          format={(n) => String(n)}
          onChange={(min, max) => onChange({ minKd: min, maxKd: max })}
          presets={[
            { label: t("Easy", "容易"), min: "", max: "29" },
            { label: t("Medium", "中等"), min: "30", max: "49" },
            { label: t("Hard", "困难"), min: "50", max: "69" },
            { label: t("Very hard", "非常困难"), min: "70", max: "" },
          ]}
        />
        <RangeFilter
          title={t("Cost per click", "每次点击费用")}
          unit="$"
          stops={CPC_STOPS}
          openEnded
          step="0.01"
          data={loaded.map((row) => row.cpc)}
          min={values.minCpc}
          max={values.maxCpc}
          format={(n) => `$${n}`}
          onChange={(min, max) => onChange({ minCpc: min, maxCpc: max })}
          presets={[
            { label: t("Under $1", "低于 1 美元"), min: "", max: "0.99" },
            { label: "$1–$5", min: "1", max: "5" },
            { label: "$5+", min: "5", max: "" },
          ]}
        />
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={!hasAny}
          onClick={() => onChange(EMPTY_SAVED_KEYWORDS_FILTERS)}
        >
          {t("Clear all", "清除全部")}
        </button>
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          aria-live="polite"
          onClick={onApply}
        >
          {shown == null ? (
            <>
              <Spinner size="xs" />
              {t("Counting keywords", "正在统计关键词")}
            </>
          ) : shown === 0 ? (
            t("No keywords match", "没有匹配的关键词")
          ) : shown === loaded.length ? (
            `Show all ${fmtInt(shown)} keywords`
          ) : (
            `Show ${fmtInt(shown)} of ${fmtInt(loaded.length)} keywords`
          )}
        </button>
      </div>
    </>
  );
}
