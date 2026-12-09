import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { FunnelSimpleIcon } from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { fmtInt } from "@/client/components/optic";
import {
  EMPTY_PERFORMANCE_FILTERS,
  filterPerformanceRows,
  type PerformanceFilters,
  type PerformanceRowData,
} from "@/client/features/audit/results/AuditResultsTableFilterLogic";
import {
  ChoiceGroup,
  NumberRange,
  type FilterChip,
} from "@/client/features/audit/results/filterParts";

const DEVICE_CHOICES = [
  { value: "all", label: ["Both", "两种设备"] },
  { value: "mobile", label: ["Mobile", "移动端"] },
  { value: "desktop", label: ["Desktop", "桌面端"] },
] as const;

const STATUS_CHOICES = [
  { value: "all", label: ["Any", "不限"] },
  { value: "ok", label: ["Finished", "已完成"] },
  { value: "failed", label: ["Failed", "失败"] },
] as const;

function range(min: string, max: string) {
  if (min && max) return `${min}–${max}`;
  return min ? `${min}+` : `up to ${max}`;
}

export function chipsFor(
  filters: PerformanceFilters,
  set: (patch: Partial<PerformanceFilters>) => void,
  t: ReturnType<typeof useLocale>["t"],
): FilterChip[] {
  const chips: FilterChip[] = [];
  if (filters.device !== "all")
    chips.push({
      id: "device",
      name: t("Device", "设备"),
      value:
        filters.device === "mobile"
          ? t("Mobile", "移动端")
          : t("Desktop", "桌面端"),
      clear: () => set({ device: "all" }),
    });
  if (filters.status !== "all")
    chips.push({
      id: "status",
      name: t("Check", "检查"),
      value:
        filters.status === "ok" ? t("Finished", "已完成") : t("Failed", "失败"),
      clear: () => set({ status: "all" }),
    });
  if (filters.minPerf || filters.maxPerf)
    chips.push({
      id: "perf",
      name: t("Performance", "性能"),
      value: range(filters.minPerf, filters.maxPerf),
      clear: () => set({ minPerf: "", maxPerf: "" }),
    });
  if (filters.minSeo || filters.maxSeo)
    chips.push({
      id: "seo",
      name: "SEO",
      value: range(filters.minSeo, filters.maxSeo),
      clear: () => set({ minSeo: "", maxSeo: "" }),
    });
  if (filters.maxLcpSeconds)
    chips.push({
      id: "lcp",
      name: "LCP",
      value: `up to ${filters.maxLcpSeconds} s`,
      clear: () => set({ maxLcpSeconds: "" }),
    });
  return chips;
}

export function PerformanceFilterSheet({
  rows,
  filters,
  hasChips,
  onApply,
}: {
  rows: PerformanceRowData[];
  filters: PerformanceFilters;
  hasChips: boolean;
  onApply: (filters: PerformanceFilters) => void;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const set = (patch: Partial<PerformanceFilters>) =>
    setDraft((current) => ({ ...current, ...patch }));
  const shown = filterPerformanceRows(rows, draft).length;
  const draftChips = chipsFor(draft, set, t).length;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft(filters);
          // Bring the table up first, so the sheet opens under its button.
          document
            .querySelector(".o-area-audit .o-report")
            ?.scrollIntoView({ block: "start", behavior: "instant" });
        } else onApply(draft);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm"
            data-filter-trigger
          />
        }
      >
        <FunnelSimpleIcon aria-hidden />
        {hasChips ? t("Edit filters", "编辑筛选") : t("Filter", "筛选")}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="o-pop o-area-audit-pop o-sheet gap-0"
      >
        <div className="o-pop-h">
          <b>{t("Filter Lighthouse checks", "筛选 Lighthouse 检查")}</b>
          <span>{t("Applies when you close", "关闭后生效")}</span>
        </div>
        <div className="o-sheet-body">
          <ChoiceGroup
            title={t("Device", "设备")}
            choices={DEVICE_CHOICES}
            value={draft.device}
            onChange={(device) => set({ device })}
          />
          <ChoiceGroup
            title={t("Check", "检查")}
            choices={STATUS_CHOICES}
            value={draft.status}
            onChange={(status) => set({ status })}
          />
          <NumberRange
            title={t("Performance score", "性能评分")}
            min={draft.minPerf}
            max={draft.maxPerf}
            onChange={(minPerf, maxPerf) => set({ minPerf, maxPerf })}
          />
          <NumberRange
            title={t("SEO score", "SEO 评分")}
            min={draft.minSeo}
            max={draft.maxSeo}
            onChange={(minSeo, maxSeo) => set({ minSeo, maxSeo })}
          />
          <div className="o-fgroup">
            <div className="o-fgroup-h">
              <b>{t("Largest Contentful Paint", "最大内容绘制")}</b>
              {draft.maxLcpSeconds ? (
                <button
                  type="button"
                  onClick={() => set({ maxLcpSeconds: "" })}
                >
                  {t("Clear", "清除")}
                </button>
              ) : null}
            </div>
            <label className="o-field o-lcp-field">
              <span className="o-unit">{t("At most", "至多")}</span>
              <input
                inputMode="decimal"
                value={draft.maxLcpSeconds}
                placeholder="2.5"
                aria-label={t(
                  "Largest Contentful Paint, at most, in seconds",
                  "最大内容绘制时间上限（秒）",
                )}
                onChange={(event) =>
                  set({
                    maxLcpSeconds: event.target.value.replace(/[^\d.]/g, ""),
                  })
                }
              />
              <span className="o-unit">seconds</span>
            </label>
          </div>
        </div>
        <div className="o-filter-foot">
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm"
            disabled={draftChips === 0}
            onClick={() =>
              setDraft({ ...EMPTY_PERFORMANCE_FILTERS, query: draft.query })
            }
          >
            {t("Clear all", "清除全部")}
          </button>
          <button
            type="button"
            className="o-btn o-btn-primary o-sm"
            aria-live="polite"
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
          >
            {shown === 0
              ? t("No checks match", "没有匹配的检查记录")
              : shown === rows.length
                ? `Show all ${fmtInt(shown)} checks`
                : `Show ${fmtInt(shown)} of ${fmtInt(rows.length)} checks`}
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
