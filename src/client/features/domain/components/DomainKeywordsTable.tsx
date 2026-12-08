import { useLocale } from "@/client/lib/locale";
import type { ReactNode } from "react";
import {
  DataGrid,
  Difficulty,
  fmtInt,
  fmtMoney,
  type GridColumn,
} from "@/client/components/optic";
import type {
  DomainSortMode,
  KeywordRow,
  SortOrder,
} from "@/client/features/domain/types";
import { toSortMode } from "@/client/features/domain/utils";
import { ResultUrl } from "./ResultUrl";

type Props = {
  /** Hostname, for resolving relative result URLs. */
  domain: string;
  rows: KeywordRow[];
  sortMode: DomainSortMode;
  sortOrder: SortOrder;
  onSort: (sort: DomainSortMode) => void;
  selection?: {
    selected: Set<string>;
    onChange: (next: Set<string>) => void;
  };
  rowActions?: (row: KeywordRow) => ReactNode;
};

/**
 * The keywords a site ranks for: where it ranks, the visits that brings, and
 * the page that ranks. Traffic leads, because it's what the page is about.
 */
export function DomainKeywordsTable({
  domain,
  rows,
  sortMode,
  sortOrder,
  onSort,
  selection,
  rowActions,
}: Props) {
  const { t } = useLocale();
  const columns: GridColumn<KeywordRow>[] = [
    {
      id: "keyword",
      header: t("Keyword", "关键词"),
      width: "minmax(180px, 1.5fr)",
      cell: (row) => (
        <span className="o-kw" title={row.keyword}>
          <span>{row.keyword}</span>
        </span>
      ),
    },
    {
      id: "rank",
      header: t("Rank", "排名"),
      width: "72px",
      align: "end",
      sortable: true,
      cell: (row) => nil(row.position, String(row.position)),
    },
    {
      id: "traffic",
      header: t("Traffic", "流量"),
      width: "92px",
      align: "end",
      sortable: true,
      help: t(
        "Estimated visits a month from this keyword",
        "此关键词每月带来的估计访问量",
      ),
      cell: (row) => nil(row.traffic, fmtInt(Math.round(row.traffic ?? 0))),
    },
    {
      id: "volume",
      header: t("Volume", "搜索量"),
      width: "96px",
      align: "end",
      sortable: true,
      help: t("Average monthly searches", "平均月搜索量"),
      hideBelow: 640,
      cell: (row) => nil(row.searchVolume, fmtInt(row.searchVolume)),
    },
    {
      id: "score",
      header: t("Difficulty", "难度"),
      width: "112px",
      align: "end",
      sortable: true,
      help: t(
        "Organic ranking difficulty, 0–100. Higher means harder to reach Google's top 10.",
        "自然搜索排名难度，范围为 0 至 100。数值越高，越难进入 Google 前 10 名。",
      ),
      hideBelow: 760,
      cell: (row) => <Difficulty value={row.keywordDifficulty} />,
    },
    {
      id: "cpc",
      header: t("CPC", "每次点击费用"),
      width: "84px",
      align: "end",
      sortable: true,
      help: t("Cost per click in USD", "每次点击费用（美元）"),
      hideBelow: 900,
      cell: (row) => nil(row.cpc, fmtMoney(row.cpc)),
    },
    {
      id: "url",
      header: t("Ranking page", "获得排名的页面"),
      width: "minmax(140px, 1fr)",
      hideBelow: 560,
      cell: (row) => (
        <ResultUrl
          value={row.url || row.relativeUrl}
          label={row.relativeUrl ?? row.url ?? ""}
          domain={domain}
        />
      ),
    },
  ];

  return (
    <DataGrid
      label={t("Top keywords", "排名靠前的关键词")}
      columns={columns}
      rows={rows}
      getRowId={(row) => row.keyword}
      sort={{ field: sortMode, dir: sortOrder }}
      onSort={(field) => {
        const mode = toSortMode(field);
        if (mode) onSort(mode);
      }}
      selection={selection}
      rowActions={rowActions}
    />
  );
}

function nil(value: number | null, text: string) {
  return value == null ? <span className="o-nil">–</span> : text;
}
