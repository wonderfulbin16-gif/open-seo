import { useLocale } from "@/client/lib/locale";
import { CopyIcon } from "@phosphor-icons/react";
import {
  copyLines,
  DataGrid,
  type GridColumn,
  type GridSort,
} from "@/client/components/optic";
import type { TopPageRow } from "../backlinksPageTypes";
import { Authority, Count, PageText } from "./cells";
import { AUTHORITY_HELP, OpenLink } from "./shared";

/** Top pages: the pages on the looked-up site that earn the most links. */
export function PagesTable({
  rows,
  targetHost,
  sort,
  onSort,
}: {
  rows: TopPageRow[];
  targetHost: string;
  sort: GridSort;
  onSort: (field: string) => void;
}) {
  const { t } = useLocale();
  const columns: GridColumn<TopPageRow>[] = [
    {
      id: "page",
      header: t("Page", "页面"),
      width: "minmax(160px, 3fr)",
      cell: (row) =>
        row.page ? (
          <span className="bl-page" title={row.page}>
            <PageText url={row.page} targetHost={targetHost} />
          </span>
        ) : (
          <span className="o-nil">–</span>
        ),
    },
    {
      id: "backlinks",
      header: t("Backlinks", "外链"),
      width: "108px",
      align: "end",
      sortable: true,
      cell: (row) => <Count value={row.backlinks} />,
    },
    {
      id: "referringDomains",
      header: t("Referring domains", "来源域名"),
      width: "148px",
      align: "end",
      sortable: true,
      hideBelow: 480,
      cell: (row) => <Count value={row.referringDomains} />,
    },
    {
      id: "rank",
      header: t("Page authority", "页面权威度"),
      help: `Authority of this page. ${AUTHORITY_HELP}`,
      width: "136px",
      align: "end",
      sortable: true,
      hideBelow: 560,
      cell: (row) => (
        <Authority value={row.rank} label={t("Page authority", "页面权威度")} />
      ),
    },
    {
      id: "brokenBacklinks",
      header: t("Broken links", "失效链接"),
      help: t(
        "Links pointing to this page while it's broken",
        "在此页面失效期间仍指向它的链接",
      ),
      width: "116px",
      align: "end",
      sortable: true,
      hideBelow: 720,
      cell: (row) => <Count value={row.brokenBacklinks} />,
    },
  ];

  return (
    <DataGrid
      actionsWidth="72px"
      label={t("Top pages", "热门页面")}
      columns={columns}
      rows={rows}
      getRowId={(row) => row.page ?? ""}
      sort={sort}
      onSort={onSort}
      rowActions={(row) =>
        row.page ? (
          <>
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn"
              aria-label={t("Copy URL", "复制网址")}
              title={t("Copy URL", "复制网址")}
              tabIndex={-1}
              onClick={() =>
                void copyLines([row.page ?? ""], { one: "URL", many: "URLs" })
              }
            >
              <CopyIcon aria-hidden />
            </button>
            <OpenLink
              url={row.page}
              label={t("Open this page", "打开此页面")}
            />
          </>
        ) : null
      }
    />
  );
}
