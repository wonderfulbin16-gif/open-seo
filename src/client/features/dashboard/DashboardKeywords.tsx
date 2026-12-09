import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CaretRightIcon } from "@phosphor-icons/react";
import { fmtCompact, fmtInt, Seg } from "@/client/components/optic";
import { GoogleConnectionCard } from "@/client/features/integrations/GoogleConnectionCard";
import { getSearchPerformanceReport } from "@/serverFunctions/searchPerformance";
import {
  getDashboardEmergingQueries,
  getDashboardKeywords,
} from "@/serverFunctions/dashboard";
import { ExternalPage, Freshness, PanelError, pathOf } from "./parts";
import { SiteTable, type TableColumn, type TableFilter } from "./SiteTable";

const SOURCES = [
  { value: "new", label: ["New this week", "本周新增"] },
  { value: "top", label: ["Top keywords", "热门关键词"] },
  { value: "striking", label: ["Striking distance", "排名提升机会"] },
] as const;
type Source = (typeof SOURCES)[number]["value"];

const DESCRIPTIONS = {
  new: [
    "Searches where your website appeared in the latest week of Search Console data, but not in the previous four weeks.",
    "你的网站在 Search Console 最近一周出现、但此前四周未出现的搜索词。",
  ],
  top: [
    "Searches bringing the most clicks to your website over the last 28 days.",
    "过去 28 天为你的网站带来最多点击的搜索词。",
  ],
  striking: [
    "Keywords at positions 5–20 over the last 28 days. Improving the listed page could help them move higher.",
    "过去 28 天排名第 5 至 20 位的关键词。优化对应页面可能有助于提升排名。",
  ],
} as const;

type Keyword = {
  query: string;
  page?: string;
  clicks: number;
  impressions: number;
  position: number;
};

const COUNT_STOPS = [0, 10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000];
const CLICK_STOPS = [0, 1, 5, 10, 50, 100, 500, 1000, 5000];
const POSITION_STOPS = [1, 3, 5, 10, 20, 30, 50, 100];

/** Search Console keywords: new this week, the top earners, and the near misses. */
export function DashboardKeywords({
  projectId,
  connected,
  siteUrl,
}: {
  projectId: string;
  connected: boolean;
  siteUrl: string | null;
}) {
  const { t } = useLocale();
  const [source, setSource] = useState<Source>("new");
  const emerging = useQuery({
    queryKey: ["dashboardEmergingQueries", projectId, siteUrl],
    queryFn: () => getDashboardEmergingQueries({ data: { projectId } }),
    enabled: connected && source === "new",
    staleTime: 10 * 60_000,
    retry: false,
  });
  const keywords = useQuery({
    queryKey: ["dashboardGscKeywords", projectId, siteUrl],
    queryFn: () => getDashboardKeywords({ data: { projectId } }),
    enabled: connected && source === "top",
    staleTime: 10 * 60_000,
    retry: false,
  });
  const striking = useQuery({
    queryKey: ["dashboardGscReport", projectId, siteUrl, "last_28_days"],
    queryFn: () =>
      getSearchPerformanceReport({
        data: { projectId, dateRange: "last_28_days" },
      }),
    enabled: connected && source === "striking",
    staleTime: 10 * 60_000,
  });
  if (!connected)
    return (
      <div className="o-dash-connect">
        <GoogleConnectionCard provider="gsc" projectId={projectId} prominent />
      </div>
    );

  const query =
    source === "new" ? emerging : source === "top" ? keywords : striking;
  const cached =
    source === "new" ? emerging.data : source === "top" ? keywords.data : null;
  const result =
    source === "striking"
      ? striking.data && {
          connected: striking.data.connected,
          rows: striking.data.connected ? striking.data.strikingDistance : [],
        }
      : cached?.value;
  if (result && !result.connected)
    return (
      <div className="o-dash-connect">
        <GoogleConnectionCard provider="gsc" projectId={projectId} prominent />
      </div>
    );

  const rows: Keyword[] = result?.rows ?? [];
  const showPages = source === "striking";
  // On a phone each list keeps the number it is about and drops the others.
  const key =
    source === "new" ? "impressions" : source === "top" ? "clicks" : "position";
  const narrow = (id: string) => (id === key ? undefined : 560);
  const columns: TableColumn<Keyword>[] = [
    {
      id: "query",
      header: t("Keyword", "关键词"),
      width: showPages ? "minmax(180px, 1fr)" : "minmax(160px, 1fr)",
      cell: (row) => (
        <span className="o-kw" title={row.query}>
          <span>{row.query}</span>
        </span>
      ),
      sortValue: (row) => row.query.toLowerCase(),
    },
    ...(showPages
      ? [
          {
            id: "page",
            header: t("Page", "页面"),
            width: "minmax(180px, 1fr)",
            hideBelow: 720,
            cell: (row: Keyword) => (
              <ExternalPage url={row.page ?? null} label={pathOf(row.page)} />
            ),
            sortValue: (row: Keyword) => row.page ?? "",
          },
        ]
      : []),
    {
      id: "impressions",
      header: t("Impressions", "展示次数"),
      width: "120px",
      align: "end",
      hideBelow: narrow("impressions"),
      cell: (row) => fmtInt(row.impressions),
      sortValue: (row) => row.impressions,
    },
    {
      id: "clicks",
      header: t("Clicks", "点击次数"),
      width: "96px",
      align: "end",
      hideBelow: narrow("clicks"),
      cell: (row) => fmtInt(row.clicks),
      sortValue: (row) => row.clicks,
    },
    {
      id: "position",
      header: t("Avg. position", "平均排名"),
      width: "120px",
      align: "end",
      hideBelow: narrow("position"),
      cell: (row) => row.position.toFixed(1),
      sortValue: (row) => row.position,
    },
  ];
  const filters: TableFilter<Keyword>[] = [
    {
      id: "query",
      label: t("Keyword", "关键词"),
      kind: "text",
      get: (row) => row.query,
      placeholder: t("pricing, near me", "例如：价格、附近"),
    },
    ...(showPages
      ? [
          {
            id: "page",
            label: t("Page", "页面"),
            kind: "text" as const,
            get: (row: Keyword) => row.page ?? "",
            placeholder: "/blog/",
          },
        ]
      : []),
    {
      id: "impressions",
      label: t("Impressions", "展示次数"),
      kind: "range",
      get: (row) => row.impressions,
      stops: COUNT_STOPS,
      openEnded: true,
      format: (n) => fmtCompact(n),
      presets: [
        { label: "100+", min: "100", max: "" },
        { label: "1K+", min: "1000", max: "" },
      ],
    },
    {
      id: "clicks",
      label: t("Clicks", "点击次数"),
      kind: "range",
      get: (row) => row.clicks,
      stops: CLICK_STOPS,
      openEnded: true,
      format: (n) => fmtCompact(n),
      presets: [
        { label: t("None", "无"), min: "", max: "0" },
        { label: "1+", min: "1", max: "" },
        { label: "10+", min: "10", max: "" },
      ],
    },
    {
      id: "position",
      label: t("Average position", "平均排名"),
      kind: "range",
      get: (row) => row.position,
      stops: POSITION_STOPS,
      openEnded: true,
      step: "0.1",
      format: (n) => String(n),
      presets: [
        { label: t("Top 3", "前 3 名"), min: "", max: "3" },
        { label: t("Top 10", "前 10 名"), min: "", max: "10" },
        { label: "11–20", min: "11", max: "20" },
      ],
    },
  ];

  return (
    <SiteTable
      label={t("Search Console keywords", "Search Console 关键词")}
      noun={{ one: "keyword", many: "keywords", chinese: "关键词" }}
      resetKey={source}
      views={
        <Seg
          size="sm"
          label={t("Keyword list", "关键词列表")}
          value={source}
          onChange={setSource}
          options={SOURCES.map(({ value, label }) => ({
            value,
            label: t(label[0], label[1]),
          }))}
        />
      }
      description={
        <>
          {t(DESCRIPTIONS[source][0], DESCRIPTIONS[source][1])}
          {cached ? <Freshness {...cached} /> : null}
        </>
      }
      actions={
        <Link
          to="/p/$projectId/search-performance"
          params={{ projectId }}
          className="o-btn o-btn-quiet o-sm o-dash-link"
        >
          {t("GSC insights", "Search Console 数据")}
          <CaretRightIcon aria-hidden />
        </Link>
      }
      rows={rows}
      columns={columns}
      getRowId={(row) => `${row.query}\u0000${row.page ?? ""}`}
      filters={filters}
      initialSort={{
        field: source === "top" ? "clicks" : "impressions",
        dir: "desc",
      }}
      isLoading={query.isPending}
      error={
        query.isError ? (
          <PanelError
            title={t("Couldn't load keywords", "无法加载关键词")}
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : null
      }
      empty={
        source === "new"
          ? emerging.data?.value.hasSearchData === false
            ? {
                title: t("No search data yet", "暂无搜索数据"),
                description: t(
                  "Google hasn't reported searches for your website yet.",
                  "Google 暂未报告你的网站的搜索数据。",
                ),
              }
            : {
                title: t("No new keywords this week", "本周没有新增关键词"),
                description: t(
                  "See your existing searches under Top keywords.",
                  "可在「热门关键词」查看已有搜索词。",
                ),
              }
          : source === "striking"
            ? {
                title: t(
                  "No keywords at positions 5–20 in this period",
                  "这段时间没有排名第 5 至 20 位的关键词",
                ),
              }
            : { title: t("No keywords yet", "暂无关键词") }
      }
    />
  );
}
