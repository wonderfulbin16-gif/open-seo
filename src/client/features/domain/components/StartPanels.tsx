import { researchScopeCopy } from "@/client/features/domain/components/researchScopeCopy";
import { useLocale } from "@/client/lib/locale";
import { useQuery } from "@tanstack/react-query";
import {
  CaretRightIcon,
  FileTextIcon,
  ClockCounterClockwiseIcon,
  KeyIcon,
  MagnifyingGlassIcon,
  SparkleIcon,
  TrendUpIcon,
  XIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import { CountryFlag } from "@/client/components/CountryFlag";
import type { DomainSearchHistoryItem } from "@/client/hooks/useDomainSearchHistory";
import { projectContextQueryKey } from "@/client/features/projects/project-context/shared";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { getProjectContext } from "@/serverFunctions/projectContext";
import { LOCATION_OPTIONS } from "@/shared/keyword-locations";
import { Favicon } from "@/client/components/optic";

const MAX_COMPETITORS = 3;

const WHAT_YOU_GET = [
  {
    icon: TrendUpIcon,
    title: ["Organic traffic", "自然搜索流量"] as const,
    note: [
      "Estimated visits a month from Google, and how many keywords rank",
      "估计每月来自 Google 的访问量，以及获得排名的关键词数量",
    ] as const,
  },
  {
    icon: KeyIcon,
    title: ["Top keywords", "排名靠前的关键词"] as const,
    note: [
      "Each keyword's rank, traffic, volume and ranking page",
      "各关键词的排名、流量、搜索量及获得排名的页面",
    ] as const,
  },
  {
    icon: FileTextIcon,
    title: ["Top pages", "热门页面"] as const,
    note: [
      "The pages that bring the most traffic, and their keywords",
      "流量最高的页面及其关键词",
    ] as const,
  },
];

const relative = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
  style: "short",
});
const chineseRelative = new Intl.RelativeTimeFormat("zh-CN", {
  numeric: "auto",
  style: "short",
});

function ago(timestamp: number, locale: string) {
  const formatter = locale === "zh-CN" ? chineseRelative : relative;
  const minutes = Math.round((timestamp - Date.now()) / 60_000);
  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  return formatter.format(Math.round(hours / 24), "day");
}

/** The project's site and its saved competitors, as one-click lookups. */
function useSuggestedSites(projectId: string) {
  const { t } = useLocale();
  const projectsQuery = useQuery(projectsQueryOptions());
  const contextQuery = useQuery({
    queryKey: projectContextQueryKey(projectId),
    queryFn: () => getProjectContext({ data: { projectId } }),
  });
  const ownDomain = projectsQuery.data?.find(
    (project) => project.id === projectId,
  )?.domain;
  return [
    ...(ownDomain
      ? [{ domain: ownDomain, note: t("Your website", "你的网站") }]
      : []),
    ...(contextQuery.data?.competitors ?? [])
      .slice(0, MAX_COMPETITORS)
      .map((competitor) => ({
        domain: competitor.domain,
        note: t("Competitor", "竞争对手"),
      })),
  ];
}

/** Before a lookup: past lookups, and the sites worth looking up next. */
export function StartPanels({
  projectId,
  history,
  historyLoaded,
  onSelectHistory,
  onRemoveHistory,
  onLookUp,
}: {
  projectId: string;
  history: DomainSearchHistoryItem[];
  historyLoaded: boolean;
  onSelectHistory: (item: DomainSearchHistoryItem) => void;
  onRemoveHistory: (timestamp: number) => void;
  onLookUp: (domain: string) => void;
}) {
  const { locale, t } = useLocale();
  const looked = new Set(history.map((item) => item.domain));
  const sites = useSuggestedSites(projectId).filter(
    (site) => !looked.has(site.domain),
  );
  const hasHistory = history.length > 0;
  // Until history loads, hold the layout rather than flash the first-visit copy.
  if (!historyLoaded) return null;

  return (
    <div className={cn("o-start", sites.length === 0 && "o-one")}>
      <section
        className="o-panel o-thick o-cast"
        aria-labelledby="dom-recent-title"
      >
        <div className="o-sub-head">
          <h2 className="o-sub-title o-dom-sub-title" id="dom-recent-title">
            {hasHistory ? (
              <ClockCounterClockwiseIcon aria-hidden />
            ) : (
              <MagnifyingGlassIcon aria-hidden />
            )}
            {hasHistory
              ? t("Recent searches", "最近搜索")
              : t("What a lookup shows", "查询内容")}
          </h2>
        </div>
        {hasHistory ? (
          <ul className="o-tiles">
            {history.slice(0, 8).map((item) => (
              <li key={item.timestamp}>
                <button
                  type="button"
                  className="o-tile o-has-remove"
                  onClick={() => onSelectHistory(item)}
                >
                  <Favicon domain={item.domain} />
                  <span className="o-tile-main">
                    <b>{item.domain}</b>
                    <small>
                      {researchScopeCopy(item.scope, locale).label}
                      {item.locationCode != null ? (
                        <>
                          <span aria-hidden>·</span>
                          <CountryFlag locationCode={item.locationCode} />
                          {LOCATION_OPTIONS.find(
                            (option) => option.code === item.locationCode,
                          )?.label ?? item.locationCode}
                        </>
                      ) : null}
                    </small>
                  </span>
                  <span className="o-note o-tnum">
                    {ago(item.timestamp, locale)}
                  </span>
                </button>
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn o-remove"
                  aria-label={t(
                    `Remove ${item.domain} from recent searches`,
                    `从最近搜索中移除 ${item.domain}`,
                  )}
                  onClick={() => onRemoveHistory(item.timestamp)}
                >
                  <XIcon aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="o-tiles">
            {WHAT_YOU_GET.map((item) => (
              <li key={item.title[0]} className="o-tile o-dom-static">
                <item.icon aria-hidden />
                <span className="o-tile-main">
                  <b>{t(item.title[0], item.title[1])}</b>
                  <small>{t(item.note[0], item.note[1])}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {sites.length > 0 ? (
        <section
          className="o-panel o-thick o-cast"
          aria-labelledby="dom-suggested-title"
        >
          <div className="o-sub-head">
            <h2
              className="o-sub-title o-dom-sub-title"
              id="dom-suggested-title"
            >
              <SparkleIcon aria-hidden />
              {t("Your site and competitors", "你的网站和竞争对手")}
            </h2>
          </div>
          <ul className="o-tiles">
            {sites.map((site) => (
              <li key={site.domain}>
                <button
                  type="button"
                  className="o-tile"
                  onClick={() => onLookUp(site.domain)}
                >
                  <Favicon domain={site.domain} />
                  <span className="o-tile-main">
                    <b>{site.domain}</b>
                  </span>
                  <span className="o-note">{site.note}</span>
                  <CaretRightIcon className="o-chev" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
