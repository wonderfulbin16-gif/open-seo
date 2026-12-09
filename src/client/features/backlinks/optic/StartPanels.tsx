import { researchScopeCopy } from "@/client/features/domain/components/researchScopeCopy";
import { useLocale } from "@/client/lib/locale";
import { useQuery } from "@tanstack/react-query";
import {
  CaretRightIcon,
  ClockCounterClockwiseIcon,
  LinkIcon,
  MagnifyingGlassIcon,
  SparkleIcon,
  TrendUpIcon,
  XIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import type { BacklinksSearchHistoryItem } from "@/client/hooks/useBacklinksSearchHistory";
import { projectContextQueryKey } from "@/client/features/projects/project-context/shared";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { getProjectContext } from "@/serverFunctions/projectContext";
import {
  defaultScopeForInput,
  type ResearchScope,
} from "@/shared/researchScope";
import { Favicon } from "@/client/components/optic";

const MAX_COMPETITORS = 3;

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

/** The project's own site and its saved competitors, as one-click lookups. */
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

const WHAT_YOU_GET = [
  {
    icon: LinkIcon,
    title: ["Who links to a site", "网站的外链来源"] as const,
    note: [
      "Every linking site and link, with authority and anchor text",
      "所有来源网站和链接，以及权威度和锚文本",
    ] as const,
  },
  {
    icon: TrendUpIcon,
    title: ["Links won and lost", "新增与丢失的链接"] as const,
    note: [
      "A year of growth, month by month",
      "过去一年逐月的增长趋势",
    ] as const,
  },
  {
    icon: SparkleIcon,
    title: ["Pages that earn links", "获得外链的页面"] as const,
    note: [
      "The site's most linked pages, to learn from or reclaim",
      "被链接最多的页面，有助于分析和找回外链",
    ] as const,
  },
];

/** Before a lookup: past lookups, and the sites worth looking up next. */
export function StartPanels({
  projectId,
  history,
  historyLoaded,
  onRemove,
  onLookUp,
}: {
  projectId: string;
  history: BacklinksSearchHistoryItem[];
  historyLoaded: boolean;
  onRemove: (timestamp: number) => void;
  onLookUp: (values: { target: string; scope: ResearchScope }) => void;
}) {
  const { locale, t } = useLocale();
  const suggested = useSuggestedSites(projectId);
  const firstVisit = historyLoaded && history.length === 0;

  return (
    <div
      className={cn("o-start", suggested.length === 0 && "o-one")}
      data-testid="backlinks-start"
    >
      <section
        className="o-panel o-thick o-cast"
        aria-labelledby="bl-recent-title"
      >
        <div className="o-sub-head">
          <h2 className="o-sub-title bl-title-ic" id="bl-recent-title">
            {firstVisit ? (
              <MagnifyingGlassIcon aria-hidden />
            ) : (
              <ClockCounterClockwiseIcon aria-hidden />
            )}
            {firstVisit
              ? t("What a lookup shows", "查询内容")
              : t("Recent lookups", "最近查询")}
          </h2>
        </div>
        {firstVisit ? (
          <ul className="o-tiles">
            {WHAT_YOU_GET.map((item) => (
              <li key={item.title[0]}>
                <div className="o-tile bl-tile-static">
                  <item.icon aria-hidden />
                  <span className="o-tile-main">
                    <b>{t(item.title[0], item.title[1])}</b>
                    <small>{t(item.note[0], item.note[1])}</small>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="o-tiles">
            {history.slice(0, 8).map((item) => (
              <li key={item.timestamp}>
                <button
                  type="button"
                  className="o-tile o-has-remove bl-tile-btn"
                  onClick={() =>
                    onLookUp({ target: item.target, scope: item.scope })
                  }
                >
                  <Favicon domain={item.target.split("/")[0] ?? ""} />
                  <span className="o-tile-main">
                    <b>{item.target}</b>
                    <small>{researchScopeCopy(item.scope, locale).label}</small>
                  </span>
                  <span className="o-note o-tnum">
                    {ago(item.timestamp, locale)}
                  </span>
                </button>
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn o-remove"
                  aria-label={t(
                    `Remove ${item.target} from recent lookups`,
                    `从最近查询中移除 ${item.target}`,
                  )}
                  onClick={() => onRemove(item.timestamp)}
                >
                  <XIcon aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {suggested.length > 0 ? (
        <section
          className="o-panel o-thick o-cast"
          aria-labelledby="bl-suggested-title"
        >
          <div className="o-sub-head">
            <h2 className="o-sub-title bl-title-ic" id="bl-suggested-title">
              <SparkleIcon aria-hidden />
              {t("Your site and competitors", "你的网站和竞争对手")}
            </h2>
          </div>
          <ul className="o-tiles">
            {suggested.map((site) => (
              <li key={site.domain}>
                <button
                  type="button"
                  className="o-tile bl-tile-btn"
                  onClick={() =>
                    onLookUp({
                      target: site.domain,
                      scope: defaultScopeForInput(site.domain),
                    })
                  }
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
