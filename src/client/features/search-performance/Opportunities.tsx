import { useLocale } from "@/client/lib/locale";
import { useMemo, useState } from "react";
import { MagnifyingGlassMinusIcon, TargetIcon } from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  Pager,
  type GridSort,
} from "@/client/components/optic";
import { SEARCH_PERFORMANCE_PAGE_SIZES } from "@/types/schemas/search-performance";
import {
  opportunityColumns,
  type OpportunityRow,
} from "./SearchPerformanceColumns";
import type { DetailSelection } from "./searchPerformanceQueries";
import { Footer, Message, nextSort, sortRows } from "./tableParts";

function opportunityValue(row: OpportunityRow, field: string) {
  if (field === "clicks") return row.clicks;
  if (field === "position") return row.position;
  return row.impressions;
}

/** Queries one push from the top results, ready to save or track. */
export function Opportunities({
  rows,
  page,
  pageSize,
  onPage,
  onPageSize,
  filtered,
  onClearFilters,
  selected,
  onSelectedChange,
  current,
  onOpen,
}: {
  rows: OpportunityRow[];
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  filtered: boolean;
  onClearFilters: () => void;
  selected: Set<string>;
  onSelectedChange: (next: Set<string>) => void;
  current: DetailSelection | null;
  onOpen: (selection: DetailSelection) => void;
}) {
  const { t } = useLocale();
  const [sort, setSort] = useState<GridSort>({
    field: "impressions",
    dir: "desc",
  });
  const columns = useMemo(() => opportunityColumns(), []);
  const sorted = useMemo(
    () => sortRows(rows, sort, opportunityValue),
    [rows, sort],
  );
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const start = (page - 1) * pageSize;
  const pageRows = sorted.slice(start, start + pageSize);

  if (rows.length === 0) {
    return filtered ? (
      <Message
        icon={MagnifyingGlassMinusIcon}
        title={t(
          "No opportunities match these filters",
          "没有机会符合筛选条件",
        )}
        actions={
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            onClick={onClearFilters}
          >
            {t("Clear filters", "清除筛选")}
          </button>
        }
      />
    ) : (
      <Message
        icon={TargetIcon}
        title={t("No opportunities in these dates", "此期间没有机会")}
      >
        {t(
          "Opportunities are queries whose best page ranks 5 to 20, where a better page could reach the top results. They appear here once Search Console reports some.",
          "优化机会指最佳页面排名在第 5 至 20 位的查询。改进页面后，有机会进入前列。Search Console 提供相关数据后会显示在这里。",
        )}
      </Message>
    );
  }
  if (pageRows.length === 0) {
    return (
      <Message
        icon={MagnifyingGlassMinusIcon}
        title={t("This page is past the end", "已超出最后一页")}
        actions={
          <button
            type="button"
            className="o-btn o-btn-secondary o-sm"
            onClick={() => onPage(1)}
          >
            {t("Go to the first page", "前往第一页")}
          </button>
        }
      />
    );
  }

  return (
    <>
      <p className="sp-tab-note">
        {t(
          "Queries where your best page ranks 5 to 20.",
          "你的网站最佳页面排在第 5 至 20 位的查询词。",
        )}
      </p>
      <DataGrid
        label={t("Opportunities", "优化机会")}
        columns={columns}
        rows={pageRows}
        getRowId={(row) => row.query}
        sort={sort}
        onSort={(field) => {
          setSort((currentSort) => nextSort(currentSort, field));
          onPage(1);
        }}
        selection={{ selected, onChange: onSelectedChange }}
        currentRowId={current?.dimension === "query" ? current.key : null}
        onRowOpen={(row) => onOpen({ dimension: "query", key: row.query })}
      />
      <Footer
        range={
          pageCount > 1
            ? `${fmtInt(start + 1)}–${fmtInt(start + pageRows.length)} of ${fmtInt(rows.length)} opportunities`
            : `${fmtInt(rows.length)} ${rows.length === 1 ? "opportunity" : "opportunities"}`
        }
        pageSize={pageSize}
        onPageSize={onPageSize}
        showSizes={rows.length > SEARCH_PERFORMANCE_PAGE_SIZES[0]}
        pager={<Pager page={page} pageCount={pageCount} onPage={onPage} />}
        busy={false}
      />
    </>
  );
}
