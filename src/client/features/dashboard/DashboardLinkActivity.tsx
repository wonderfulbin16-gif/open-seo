import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { WarningIcon, LinkIcon } from "@phosphor-icons/react";
import { fmtInt } from "@/client/components/optic";
import { getErrorCode } from "@/client/lib/error-messages";
import { GetCreditsButton } from "@/client/features/billing/InsufficientCreditsError";
import { getDashboardLinkActivity } from "@/serverFunctions/dashboard";
import {
  DashPanel,
  ExternalPage,
  Freshness,
  Ghost,
  InfoTip,
  PanelError,
  PanelLink,
} from "./parts";

/**
 * Sites that started linking to the project's website this week, newest
 * sites first; individual new links when no new site turned up.
 */
export function DashboardLinkActivity({
  projectId,
  domain,
}: {
  projectId: string;
  domain: string;
}) {
  const { t } = useLocale();
  const query = useQuery({
    queryKey: ["dashboardLinkActivity", projectId, domain],
    queryFn: () => getDashboardLinkActivity({ data: { projectId } }),
    staleTime: 86400_000,
    retry: false,
  });
  const data = query.data;
  const outOfCredits = getErrorCode(query.error) === "INSUFFICIENT_CREDITS";

  return (
    <DashPanel
      id="links"
      title={t("New backlinks", "新增外链")}
      icon={<LinkIcon className="o-dash-src-ic" aria-hidden />}
      meta={
        <>
          {t("Found in the past week", "过去一周发现")}
          <InfoTip label={t("About new links", "关于新增链接")}>
            <p>
              {t(
                "We show new linking sites first.",
                "优先显示新增外链的来源网站。",
              )}
            </p>
            <p>
              {t(
                "A link may be older than the date it was found.",
                "链接的创建时间可能早于发现日期。",
              )}
            </p>
          </InfoTip>
        </>
      }
      action={
        <PanelLink
          to="/p/$projectId"
          params={{ projectId }}
          search={{ tab: "backlinks" }}
          aria-label={t("View all new backlinks", "查看全部新增外链")}
        >
          {t("All backlinks", "所有外链")}
        </PanelLink>
      }
    >
      {query.isError ? (
        outOfCredits ? (
          <div className="o-msg o-compact o-dash-fill" role="alert">
            <span className="o-ic o-warn">
              <WarningIcon aria-hidden />
            </span>
            <h3>{t("You're out of credits", "积分不足")}</h3>
            <p>
              {t(
                "New backlinks are checked once a day, using a few credits.",
                "每天检查一次新增外链，会消耗少量积分。",
              )}
            </p>
            <div className="o-actions">
              <GetCreditsButton />
            </div>
          </div>
        ) : (
          <PanelError
            title={t("Couldn't load new links", "无法加载新增链接")}
            error={query.error}
            icon={WarningIcon}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        )
      ) : !data ? (
        <div className="o-dash-body" aria-hidden>
          <ul className="o-dash-list">
            {[58, 44, 66, 50, 38].map((width, index) => (
              <li key={index}>
                <Ghost width={`${width}%`} />
                <Ghost width={28} className="o-dash-n" />
              </li>
            ))}
          </ul>
        </div>
      ) : data.value.length ? (
        <div className="o-dash-body">
          <div className="o-dash-list-head" aria-hidden>
            <span>{t("Referring domain", "来源域名")}</span>
            <span>{t("Backlinks", "外链")}</span>
          </div>
          <ul className="o-dash-list">
            {data.value.slice(0, 5).map((row, index) => (
              <li key={row.domain ?? index}>
                <span className="o-dash-kw">
                  <ExternalPage
                    url={row.domain ? `https://${row.domain}` : null}
                    label={row.domain}
                  />
                </span>
                <span className="o-tnum o-dash-n">
                  {row.backlinks == null ? "–" : fmtInt(row.backlinks)}
                </span>
              </li>
            ))}
          </ul>
          <Freshness {...data} />
        </div>
      ) : data.links.length ? (
        <div className="o-dash-body">
          <div className="o-dash-list-head" aria-hidden>
            <span>{t("Referring page", "来源页面")}</span>
            <span>{t("Anchor", "锚文本")}</span>
          </div>
          <ul className="o-dash-list o-dash-pairs">
            {data.links.slice(0, 5).map((row, index) => (
              <li key={`${row.urlFrom}:${index}`}>
                <span className="o-dash-kw">
                  <ExternalPage url={row.urlFrom} label={row.domainFrom} />
                </span>
                <span className="o-dash-anchor" title={row.anchor ?? undefined}>
                  {row.anchor || "–"}
                </span>
              </li>
            ))}
          </ul>
          <Freshness {...data} />
        </div>
      ) : (
        <div className="o-msg o-compact o-dash-fill">
          <span className="o-ic">
            <LinkIcon aria-hidden />
          </span>
          <h3>{t("No new links this week", "本周没有新增链接")}</h3>
          <p>
            {t(
              "Explore the sites already linking to you.",
              "查看已链接到你的网站。",
            )}
          </p>
          <div className="o-actions">
            <Link
              to="/p/$projectId"
              params={{ projectId }}
              search={{ tab: "backlinks" }}
              className="o-btn o-btn-secondary o-sm"
            >
              {t("View backlinks", "查看外链")}
            </Link>
          </div>
          <Freshness {...data} />
        </div>
      )}
    </DashPanel>
  );
}
