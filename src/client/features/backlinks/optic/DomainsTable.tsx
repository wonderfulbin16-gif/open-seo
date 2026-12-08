import { useLocale } from "@/client/lib/locale";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  type GridColumn,
  type GridSort,
  Favicon,
} from "@/client/components/optic";
import type { ReferringDomainRow } from "../backlinksPageTypes";
import { Authority, Count, SeenDate, SpamScore } from "./cells";
import { AUTHORITY_HELP, OpenLink, SPAM_HELP } from "./shared";

function siteUrl(domain: string) {
  return /^https?:\/\//.test(domain) ? domain : `https://${domain}`;
}

/** Referring domains: every site that links here, one row each. */
export function DomainsTable({
  rows,
  sort,
  onSort,
  onLookUp,
}: {
  rows: ReferringDomainRow[];
  sort: GridSort;
  onSort: (field: string) => void;
  onLookUp: (domain: string) => void;
}) {
  const { t } = useLocale();
  const columns: GridColumn<ReferringDomainRow>[] = [
    {
      id: "domain",
      header: t("Domain", "域名"),
      width: "minmax(140px, 2fr)",
      sortable: true,
      cell: (row) =>
        row.domain ? (
          <span className="bl-src">
            <Favicon domain={row.domain} />
            <span className="bl-src-text" title={row.domain}>
              <b>{row.domain}</b>
            </span>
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
      id: "referringPages",
      header: t("Linking pages", "来源页面"),
      width: "124px",
      align: "end",
      sortable: true,
      hideBelow: 820,
      cell: (row) => <Count value={row.referringPages} />,
    },
    {
      id: "rank",
      header: t("Domain authority", "域名权威度"),
      help: `Authority of this site. ${AUTHORITY_HELP}`,
      width: "136px",
      align: "end",
      sortable: true,
      hideBelow: 480,
      cell: (row) => (
        <Authority
          value={row.rank}
          label={t("Domain authority", "域名权威度")}
        />
      ),
    },
    {
      id: "spamScore",
      header: t("Spam", "垃圾链接"),
      help: `Spam score of this site's links, 0–100. ${SPAM_HELP}`,
      width: "72px",
      align: "end",
      sortable: true,
      hideBelow: 520,
      cell: (row) => <SpamScore value={row.spamScore} />,
    },
    {
      id: "firstSeen",
      header: t("First seen", "首次发现"),
      help: t(
        "When the crawler first found a link from this site",
        "抓取程序首次发现来自此网站的链接的时间",
      ),
      width: "104px",
      align: "end",
      sortable: true,
      hideBelow: 640,
      cell: (row) => <SeenDate value={row.firstSeen} />,
    },
    {
      id: "brokenBacklinks",
      header: t("Broken links", "失效链接"),
      help: t(
        "Links from this site that point to broken pages here",
        "此网站指向当前网站失效页面的链接",
      ),
      width: "116px",
      align: "end",
      sortable: true,
      hideBelow: 960,
      cell: (row) => (
        <Count
          value={row.brokenBacklinks}
          title={
            row.brokenPages
              ? `${fmtInt(row.brokenBacklinks)} broken links to ${fmtInt(row.brokenPages)} broken ${row.brokenPages === 1 ? "page" : "pages"}`
              : undefined
          }
        />
      ),
    },
  ];

  return (
    <DataGrid
      actionsWidth="72px"
      label={t("Referring domains", "来源域名")}
      columns={columns}
      rows={rows}
      getRowId={(row) => row.domain ?? ""}
      sort={sort}
      onSort={onSort}
      rowActions={(row) =>
        row.domain ? (
          <>
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn"
              aria-label={`Look up links to ${row.domain}`}
              title={t(
                "Look up this site's backlinks in a new tab",
                "在新标签页查询此网站的外链",
              )}
              tabIndex={-1}
              onClick={() => onLookUp(row.domain ?? "")}
            >
              <MagnifyingGlassIcon aria-hidden />
            </button>
            <OpenLink url={siteUrl(row.domain)} label={`Open ${row.domain}`} />
          </>
        ) : null
      }
    />
  );
}
