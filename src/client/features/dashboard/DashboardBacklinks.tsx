import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { WarningIcon } from "@phosphor-icons/react";
import { Favicon, fmtInt, Seg } from "@/client/components/optic";
import { getErrorCode } from "@/client/lib/error-messages";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { getDashboardBacklinks } from "@/serverFunctions/dashboard";
import {
  ExternalPage,
  formatSeenDay,
  Freshness,
  PanelError,
  pathOf,
} from "./parts";
import { SiteTable, type TableColumn, type TableFilter } from "./SiteTable";

const KINDS = [
  { value: "new", label: ["New this week", "本周新增"] },
  { value: "lost", label: ["Lost links", "已丢失的外链"] },
  { value: "all", label: ["Active links", "有效外链"] },
] as const;
type Kind = (typeof KINDS)[number]["value"];

const DESCRIPTIONS = {
  new: [
    "Links to your website found in the past week. A link may be older than the date it was found.",
    "过去一周发现的外链。外链的创建日期可能早于发现日期。",
  ],
  lost: [
    "Links that were found before but are no longer there. Last checked is when we last checked the link, not when it disappeared.",
    "曾经发现、目前已失效的外链。最近检查日期表示上次确认链接的日期，链接可能更早就已失效。",
  ],
  all: [
    "Recently found links that still point to your website.",
    "近期发现且仍指向你的网站的外链。",
  ],
} as const;

type Backlink = Awaited<
  ReturnType<typeof getDashboardBacklinks>
>["value"][number];

const RANK_STOPS = [0, 50, 100, 200, 300, 400, 500, 600, 800, 1000];
const SPAM_STOPS = [0, 10, 20, 30, 40, 50, 60, 80, 100];

/** Links to the website: new this week, lost, and still active. */
export function DashboardBacklinks({
  projectId,
  domain,
}: {
  projectId: string;
  domain: string;
}) {
  const { t } = useLocale();
  const [kind, setKind] = useState<Kind>("new");
  const query = useQuery({
    queryKey: ["dashboardBacklinks", projectId, domain, kind],
    queryFn: () => getDashboardBacklinks({ data: { projectId, kind } }),
    staleTime: 86400_000,
    retry: false,
  });
  const outOfCredits = getErrorCode(query.error) === "INSUFFICIENT_CREDITS";
  const dateLabel =
    kind === "lost"
      ? t("Last checked", "最近检查")
      : t("First found", "首次发现");
  const dateOf = (row: Backlink) =>
    (kind === "lost" ? row.lastSeen : row.firstSeen) ?? null;

  const columns: TableColumn<Backlink>[] = [
    {
      id: "urlFrom",
      header: t("Referring page", "来源页面"),
      width: "minmax(160px, 1.2fr)",
      cell: (row) => (
        <span className="o-kw">
          <Favicon domain={row.domainFrom ?? row.urlFrom ?? ""} />
          <ExternalPage url={row.urlFrom} label={row.domainFrom} />
        </span>
      ),
      sortValue: (row) => row.domainFrom ?? row.urlFrom ?? "",
    },
    {
      id: "anchor",
      header: t("Anchor", "锚文本"),
      width: "minmax(120px, 1fr)",
      hideBelow: 640,
      cell: (row) =>
        row.anchor ? (
          <span className="o-dash-anchor" title={row.anchor}>
            {row.anchor}
          </span>
        ) : (
          <span className="o-nil">–</span>
        ),
    },
    {
      id: "urlTo",
      header: t("Target page", "目标页面"),
      width: "minmax(140px, 1fr)",
      hideBelow: 820,
      cell: (row) => <ExternalPage url={row.urlTo} label={pathOf(row.urlTo)} />,
    },
    {
      id: "follow",
      header: t("Link type", "链接类型"),
      width: "96px",
      hideBelow: 960,
      cell: (row) =>
        row.isDofollow == null ? (
          <span className="o-nil">–</span>
        ) : row.isDofollow ? (
          "Follow"
        ) : (
          <span className="o-dash-quiet-cell">Nofollow</span>
        ),
    },
    {
      id: "domainFromRank",
      header: t("Domain rank", "域名排名"),
      width: "112px",
      align: "end",
      hideBelow: 520,
      help: t(
        "How strong the linking site is, from 0 to 1,000.",
        "来源网站的权威度，范围为 0 至 1,000。",
      ),
      cell: (row) => fmtInt(row.domainFromRank),
      sortValue: (row) => row.domainFromRank,
    },
    {
      id: "spamScore",
      header: t("Spam score", "垃圾评分"),
      width: "104px",
      align: "end",
      hideBelow: 760,
      help: t(
        "How likely the link is to be spam, from 0 to 100.",
        "链接疑似垃圾的程度，范围为 0 至 100。",
      ),
      cell: (row) => fmtInt(row.spamScore),
      sortValue: (row) => row.spamScore,
    },
    {
      id: "date",
      header: dateLabel,
      width: "116px",
      align: "end",
      cell: (row) => {
        const date = dateOf(row);
        return date ? (
          <span title={date.slice(0, 10)}>{formatSeenDay(date)}</span>
        ) : (
          <span className="o-nil">–</span>
        );
      },
      sortValue: (row) => dateOf(row) ?? "",
    },
  ];
  const filters: TableFilter<Backlink>[] = [
    {
      id: "urlFrom",
      label: t("Referring page", "来源页面"),
      kind: "text",
      get: (row) => `${row.domainFrom ?? ""} ${row.urlFrom ?? ""}`,
      placeholder: t("blog, news", "例如：博客、新闻"),
    },
    {
      id: "anchor",
      label: t("Anchor text", "锚文本"),
      kind: "text",
      get: (row) => row.anchor ?? "",
      placeholder: t("brand name", "例如：品牌名称"),
    },
    {
      id: "urlTo",
      label: t("Target page", "目标页面"),
      kind: "text",
      get: (row) => row.urlTo ?? "",
      placeholder: "/pricing",
    },
    {
      id: "domainFromRank",
      label: t("Domain rank", "域名排名"),
      kind: "range",
      get: (row) => row.domainFromRank,
      stops: RANK_STOPS,
      format: (n) => fmtInt(n),
      presets: [
        { label: "100+", min: "100", max: "" },
        { label: "300+", min: "300", max: "" },
      ],
    },
    {
      id: "spamScore",
      label: t("Spam score", "垃圾评分"),
      kind: "range",
      get: (row) => row.spamScore,
      stops: SPAM_STOPS,
      format: (n) => String(n),
      presets: [
        { label: t("Under 30", "低于 30"), min: "", max: "29" },
        { label: "30+", min: "30", max: "" },
      ],
    },
    {
      id: "follow",
      label: t("Link type", "链接类型"),
      kind: "choice",
      get: (row) =>
        row.isDofollow == null ? "" : row.isDofollow ? "follow" : "nofollow",
      options: [
        { value: "follow", label: "Follow" },
        { value: "nofollow", label: "Nofollow" },
      ],
    },
  ];

  return (
    <SiteTable
      label={t("Backlinks", "外链")}
      noun={{ one: "link", many: "links", chinese: "外链" }}
      resetKey={kind}
      views={
        <Seg
          size="sm"
          label={t("Backlink list", "外链列表")}
          value={kind}
          onChange={setKind}
          options={KINDS.map(({ value, label }) => ({
            value,
            label: t(label[0], label[1]),
          }))}
        />
      }
      description={
        <>
          {t(DESCRIPTIONS[kind][0], DESCRIPTIONS[kind][1])}
          {query.data ? <Freshness {...query.data} /> : null}
        </>
      }
      rows={query.data?.value ?? []}
      columns={columns}
      getRowId={(row) =>
        `${row.urlFrom ?? ""}\u0000${row.urlTo ?? ""}\u0000${row.anchor ?? ""}`
      }
      filters={filters}
      initialSort={{ field: "date", dir: "desc" }}
      isLoading={query.isPending}
      error={
        query.isError ? (
          outOfCredits ? (
            <div className="o-msg o-msg-divider" role="alert">
              <span className="o-ic o-warn">
                <WarningIcon aria-hidden />
              </span>
              <h3>{t("You're out of credits", "积分不足")}</h3>
              <p>
                {t(
                  "Backlink lists are refreshed once a day, using credits.",
                  "外链列表每天更新一次，会消耗积分。",
                )}
              </p>
              <div className="o-actions">
                <GetCreditsButton />
              </div>
            </div>
          ) : (
            <PanelError
              title={t("Couldn't load backlinks", "无法加载外链")}
              error={query.error}
              icon={WarningIcon}
              retrying={query.isFetching}
              onRetry={() => void query.refetch()}
            />
          )
        ) : null
      }
      empty={{
        title:
          kind === "new"
            ? t("No new backlinks this week", "本周没有新增外链")
            : kind === "lost"
              ? t("No lost backlinks found", "未发现已丢失的外链")
              : t("No active backlinks found yet", "尚未发现有效外链"),
      }}
    />
  );
}
