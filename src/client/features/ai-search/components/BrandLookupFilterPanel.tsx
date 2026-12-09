import { useLocale } from "@/client/lib/locale";
import { MinusIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import {
  fmtCompact,
  fmtInt,
  RangeFilter,
  Seg,
} from "@/client/components/optic";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import {
  EMPTY_DRAFT,
  type CitationDraft,
  type RangeSpec,
} from "./citationFilters";

export function BrandLookupFilterPanel({
  noun,
  values,
  onChange,
  onApply,
  shown,
  total,
  platforms,
  range,
  rangeData,
  placeholders,
}: {
  noun: { one: string; many: string; title: string; zh: string };
  /** The draft being edited. */
  values: CitationDraft;
  onChange: (patch: Partial<CitationDraft>) => void;
  onApply: () => void;
  /** How many rows the draft would show, before it's applied. */
  shown: number;
  total: number;
  /** The platforms these rows come from. One platform needs no filter. */
  platforms: ("chat_gpt" | "google")[];
  range: RangeSpec;
  rangeData: (number | null)[];
  placeholders: { include: string; exclude: string };
}) {
  const { t } = useLocale();
  const hasAny = Object.values(values).some((value) => value.trim() !== "");
  return (
    <>
      <div className="o-pop-h">
        <b>{t(`Filter ${noun.title}`, `筛选${noun.zh}`)}</b>
        <span>{t("Applies when you close", "关闭时应用筛选")}</span>
      </div>
      <div className="o-filter-body">
        <div className="o-fgroup">
          <div className="o-terms">
            <label>
              <span>{t("Include words", "包含词语")}</span>
              <span className="o-field">
                <MagnifyingGlassIcon aria-hidden />
                <input
                  value={values.include}
                  placeholder={placeholders.include}
                  aria-label={t(
                    "Include words, separated by commas",
                    "包含词语，用英文逗号分隔",
                  )}
                  onChange={(event) =>
                    onChange({ include: event.target.value })
                  }
                />
              </span>
            </label>
            <label>
              <span>{t("Exclude words", "排除词语")}</span>
              <span className="o-field">
                <MinusIcon aria-hidden />
                <input
                  value={values.exclude}
                  placeholder={placeholders.exclude}
                  aria-label={t(
                    "Exclude words, separated by commas",
                    "排除词语，用英文逗号分隔",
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
          title={t(range.title, range.titleZh)}
          stops={range.stops}
          openEnded
          data={rangeData}
          min={values.min}
          max={values.max}
          format={(n) => fmtCompact(n)}
          onChange={(min, max) => onChange({ min, max })}
          presets={range.presets}
        />
        {platforms.length > 1 ? (
          <div className="o-fgroup">
            <div className="o-fgroup-h">
              <b>{t("Platform", "平台")}</b>
              <span className="o-hint">
                {values.platform
                  ? formatPlatformLabel(
                      values.platform === "google" ? "google" : "chat_gpt",
                    )
                  : t("Any", "不限")}
              </span>
            </div>
            <Seg
              block
              label={t("Platform", "平台")}
              value={values.platform || "all"}
              onChange={(value) =>
                onChange({ platform: value === "all" ? "" : value })
              }
              options={[
                { value: "all", label: t("All", "全部") },
                { value: "chat_gpt", label: "ChatGPT" },
                {
                  value: "google",
                  label: t("Google AI Overview", "Google AI 概览"),
                },
              ]}
            />
          </div>
        ) : null}
      </div>
      <div className="o-filter-foot">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          disabled={!hasAny}
          onClick={() => onChange(EMPTY_DRAFT)}
        >
          {t("Clear all", "清除全部")}
        </button>
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          aria-live="polite"
          onClick={onApply}
        >
          {shown === 0
            ? t(`No ${noun.many} match`, `没有匹配的${noun.zh}`)
            : shown === total
              ? t(
                  `Show all ${fmtInt(shown)} ${shown === 1 ? noun.one : noun.many}`,
                  `显示全部 ${fmtInt(shown)} 项${noun.zh}`,
                )
              : t(
                  `Show ${fmtInt(shown)} of ${fmtInt(total)} ${noun.many}`,
                  `显示 ${fmtInt(shown)} / ${fmtInt(total)} 项${noun.zh}`,
                )}
        </button>
      </div>
    </>
  );
}
