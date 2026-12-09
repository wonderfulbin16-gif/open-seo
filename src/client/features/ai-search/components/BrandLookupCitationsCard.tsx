import { useLocale } from "@/client/lib/locale";
import { useMemo, useState } from "react";
import { MagnifyingGlassMinusIcon } from "@phosphor-icons/react";
import {
  copyLines,
  DataGrid,
  ExportMenu,
  FilterChip,
  FilterSheet,
  fmtInt,
  type GridSort,
  Seg,
} from "@/client/components/optic";
import { exportRows } from "@/client/lib/exportRows";
import {
  filterQueries,
  filterTopPages,
} from "@/client/features/ai-search/brandLookupFiltering";
import type { CitationTab } from "@/client/features/ai-search/brandLookupFilterTypes";
import { useBrandLookupFilters } from "@/client/features/ai-search/useBrandLookupFilters";
import type { BrandLookupResult } from "@/types/schemas/ai-search";
import {
  brandLookupExportFilename,
  buildBrandLookupExport,
} from "./brandLookupExport";
import { BrandLookupFilterPanel } from "./BrandLookupFilterPanel";
import {
  chips,
  EMPTY_DRAFT,
  NOUNS,
  pagesDraft,
  PLACEHOLDERS,
  queriesDraft,
  RANGES,
  sortRows,
  toPages,
  toQueries,
  type CitationDraft,
  type Chip,
} from "./citationFilters";
import {
  pageColumns,
  queryColumns,
  type TopPageRow,
  type TopQueryRow,
} from "./BrandLookupCitationTables";
import { BrandLookupCitationCaption } from "./BrandLookupCitationCaption";

/**
 * Where the brand is cited: the sampled prompts whose answers cite it, and the
 * pages cited in those answers. Each prompt is one click from Prompt Explorer.
 */
export function BrandLookupCitations({
  result,
  projectId,
}: {
  result: BrandLookupResult;
  projectId: string;
}) {
  const { t } = useLocale();
  const [tab, setTab] = useState<CitationTab>("queries");
  const filters = useBrandLookupFilters(projectId);
  const [pagesSort, setPagesSort] = useState<GridSort>({
    field: "capturedVolume",
    dir: "desc",
  });
  const [queriesSort, setQueriesSort] = useState<GridSort>({
    field: "aiSearchVolume",
    dir: "desc",
  });
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<CitationDraft>(EMPTY_DRAFT);

  // The platform column only earns its place when a tab spans both platforms;
  // otherwise the caption names the one platform.
  const queryPlatforms = [...new Set(result.topQueries.map((q) => q.platform))];
  const pagePlatforms = [...new Set(result.topPages.map((p) => p.platform))];
  // Under a URL scope `resolvedTarget` carries the path; the "You" mark and
  // the Prompt Explorer brand highlight both want the bare hostname.
  const targetDomain =
    result.detectedTargetType === "domain"
      ? (result.resolvedTarget.split("/")[0] ?? null)
      : null;
  const brand = targetDomain ?? result.resolvedTarget;
  // Page rows are already narrowed server-side; say so instead of implying the
  // pre-scope "everything cited alongside the brand" set.
  const isUrlScoped = result.aggregatesAreDomainLevel;

  const pages = useMemo(
    () =>
      sortRows(
        filterTopPages(result.topPages, filters.pages.values),
        pagesSort,
        (row: TopPageRow) =>
          pagesSort.field === "mentions" ? row.mentions : row.capturedVolume,
      ),
    [result.topPages, filters.pages.values, pagesSort],
  );
  const queries = useMemo(
    () =>
      sortRows(
        filterQueries(result.topQueries, filters.queries.values),
        queriesSort,
        (row: TopQueryRow) => row.aiSearchVolume,
      ),
    [result.topQueries, filters.queries.values, queriesSort],
  );

  const onPages = tab === "pages";
  const noun = NOUNS[tab];
  const applied = onPages
    ? pagesDraft(filters.pages.values)
    : queriesDraft(filters.queries.values);
  const active = chips(tab, applied, t);
  const total = onPages ? result.topPages.length : result.topQueries.length;
  const shown = onPages ? pages.length : queries.length;
  const platforms = onPages ? pagePlatforms : queryPlatforms;
  const onePlatform = platforms.length === 1 ? platforms[0] : null;

  const apply = (next: CitationDraft) => {
    if (onPages) filters.pages.set(toPages(next));
    else filters.queries.set(toQueries(next));
  };
  const clearChip = (key: Chip["key"]) =>
    apply(
      key === "range"
        ? { ...applied, min: "", max: "" }
        : { ...applied, [key]: "" },
    );
  const openSheet = () => {
    setDraft(applied);
    // Bring the table up under the band first, so the sheet opens below its
    // button with the table in view.
    document
      .querySelector(".bl-cites")
      ?.scrollIntoView({ block: "start", behavior: "instant" });
    setOpen(true);
  };
  const applyAndClose = () => {
    apply(draft);
    setOpen(false);
  };
  const draftShown = onPages
    ? filterTopPages(result.topPages, toPages(draft)).length
    : filterQueries(result.topQueries, toQueries(draft)).length;

  const onExport = (format: "csv" | "excel" | "sheets") => {
    const table = buildBrandLookupExport(tab, pages, queries);
    void exportRows({
      format,
      feature: `brand_lookup_${tab}`,
      ...table,
      filename: brandLookupExportFilename(tab, result.resolvedTarget),
    });
  };

  return (
    <section
      className="o-panel o-results bl-cites o-thick o-cast"
      aria-label={t("Citations", "引用")}
    >
      <header className="o-res-head">
        <Seg
          label={t("Citations", "引用")}
          value={tab}
          onChange={setTab}
          options={[
            {
              value: "queries",
              label: (
                <>
                  {t("Prompts", "提示词")}{" "}
                  <span className="bl-seg-n">{result.topQueries.length}</span>
                </>
              ),
            },
            {
              value: "pages",
              label: (
                <>
                  {t("Cited pages", "被引用页面")}{" "}
                  <span className="bl-seg-n">{result.topPages.length}</span>
                </>
              ),
            },
          ]}
        />
        <div className="o-filters">
          {active.map((chip) => (
            <FilterChip
              key={chip.key}
              name={chip.name}
              value={chip.value}
              onEdit={openSheet}
              onRemove={() => clearChip(chip.key)}
            />
          ))}
          <FilterSheet
            open={open}
            onOpen={openSheet}
            onClose={applyAndClose}
            active={active.length}
            disabled={total === 0}
          >
            <BrandLookupFilterPanel
              noun={noun}
              values={draft}
              onChange={(patch) =>
                setDraft((current) => ({ ...current, ...patch }))
              }
              onApply={applyAndClose}
              shown={draftShown}
              total={total}
              platforms={platforms}
              range={RANGES[tab]}
              rangeData={
                onPages
                  ? result.topPages.map((row) => row.mentions)
                  : result.topQueries.map((row) => row.aiSearchVolume)
              }
              placeholders={PLACEHOLDERS[tab]}
            />
          </FilterSheet>
        </div>
        <span className="o-grow" />
        <ExportMenu
          disabled={shown === 0}
          label={t(
            `Export ${fmtInt(shown)} ${active.length > 0 ? "filtered " : ""}${shown === 1 ? noun.one : noun.many}`,
            `导出 ${fmtInt(shown)} 项${active.length > 0 ? "筛选后的" : ""}${noun.zh}`,
          )}
          onExport={onExport}
          onCopy={() =>
            void copyLines(
              onPages
                ? pages.map((row) => row.url)
                : queries.map((row) => row.question),
              onPages
                ? { one: "page URL", many: "page URLs" }
                : { one: "prompt", many: "prompts" },
            )
          }
          copyLabel={
            onPages
              ? t("Copy page URLs", "复制页面网址")
              : t("Copy prompts", "复制提示词")
          }
        />
      </header>
      <BrandLookupCitationCaption
        onPages={onPages}
        isUrlScoped={isUrlScoped}
        resolvedTarget={result.resolvedTarget}
        platform={onePlatform}
      />
      {total === 0 ? (
        <div className="o-msg o-msg-divider">
          <span className="o-ic">
            <MagnifyingGlassMinusIcon aria-hidden />
          </span>
          <h3>
            {isUrlScoped
              ? onPages
                ? t(
                    `None of this domain's top cited pages fall under ${result.resolvedTarget}`,
                    `域名最常被引用的页面中，没有属于 ${result.resolvedTarget} 的页面`,
                  )
                : t(
                    `No sampled prompts cited a page under ${result.resolvedTarget}`,
                    `没有抽样提示词引用 ${result.resolvedTarget} 范围内的页面`,
                  )
              : onPages
                ? t("No cited pages to show", "没有可显示的引用页面")
                : t("No prompts to show", "没有可显示的提示词")}
          </h3>
          {isUrlScoped ? (
            <p>
              {t(
                `Broaden the scope to see domain-level ${noun.many}.`,
                `扩大范围以查看域名级别的${noun.zh}。`,
              )}
            </p>
          ) : null}
        </div>
      ) : shown === 0 ? (
        <div className="o-msg o-msg-divider">
          <span className="o-ic">
            <MagnifyingGlassMinusIcon aria-hidden />
          </span>
          <h3>
            {t(
              `No ${noun.many} match these filters`,
              `没有符合筛选条件的${noun.zh}`,
            )}
          </h3>
          <p>
            {t(
              "Try fewer words, a wider range, or both platforms.",
              "可减少筛选词、扩大范围或选择两个平台。",
            )}
          </p>
          <div className="o-actions">
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              onClick={() => apply(EMPTY_DRAFT)}
            >
              {t("Clear all filters", "清除全部筛选")}
            </button>
          </div>
        </div>
      ) : (
        <>
          {onPages ? (
            <DataGrid
              label={t("Cited pages", "被引用页面")}
              columns={pageColumns({
                showPlatform: pagePlatforms.length > 1,
                targetDomain,
                projectId,
                brand,
                t,
              })}
              rows={pages}
              getRowId={(row) => `${row.platform}:${row.url}`}
              sort={pagesSort}
              onSort={(field) =>
                setPagesSort((current) => ({
                  field,
                  dir:
                    current.field === field && current.dir === "desc"
                      ? "asc"
                      : "desc",
                }))
              }
            />
          ) : (
            <DataGrid
              label={t("Prompts", "提示词")}
              columns={queryColumns({
                showPlatform: queryPlatforms.length > 1,
                projectId,
                brand,
                t,
              })}
              rows={queries}
              getRowId={(row) => `${row.platform}:${row.question}`}
              sort={queriesSort}
              onSort={(field) =>
                setQueriesSort((current) => ({
                  field,
                  dir:
                    current.field === field && current.dir === "desc"
                      ? "asc"
                      : "desc",
                }))
              }
            />
          )}
          <footer className="o-res-foot">
            <span className="o-tnum">
              {shown === total
                ? t(
                    `${fmtInt(total)} ${total === 1 ? noun.one : noun.many}`,
                    `${fmtInt(total)} 项${noun.zh}`,
                  )
                : t(
                    `${fmtInt(shown)} of ${fmtInt(total)} ${noun.many}`,
                    `显示 ${fmtInt(shown)} / ${fmtInt(total)} 项${noun.zh}`,
                  )}
            </span>
          </footer>
        </>
      )}
    </section>
  );
}
