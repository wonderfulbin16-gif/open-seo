import { useLocale } from "@/client/lib/locale";
import type { ReactNode } from "react";
import {
  FileCodeIcon,
  ShieldWarningIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { fmtInt } from "@/client/components/optic";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import { ShopifyCrawlWarning } from "@/client/features/audit/results/ShopifyCrawlWarning";
import { ShopifyRateLimitAlert } from "@/client/features/audit/results/ShopifyRateLimitAlert";
import { BotProtectionAdvice } from "@/client/features/audit/shared";
import { Notice } from "@/client/features/audit/display";
import { SUPPORT_EMAIL } from "@/client/lib/support";
import { AuditStatus } from "@/shared/audit-status";

/* ═══════════════ Notices ═══════════════ */

export function Notices({
  projectId,
  data,
  stoppedEarly,
}: {
  projectId: string;
  data: AuditResultsData;
  stoppedEarly: boolean;
}) {
  const { t } = useLocale();
  const { audit, issueGroups } = data;
  const blockedCount = data.fetchClassCounts.blocked;
  const rateLimitedCount = data.fetchClassCounts.rate_limited;
  const unreadCount = data.fetchClassCounts.error;
  const rendered = audit.config.renderJavaScript === true;
  const crawlStopped = issueGroups.some(
    (group) => group.issueType === "crawl-rate-limited",
  );
  const hasShells = issueGroups.some(
    (group) => group.issueType === "javascript-rendering-suspected",
  );
  // Shopify stores get their own notices instead of the generic advice.
  const isShopify = audit.config.sitePlatform === "shopify";
  const shopifyRateLimited = isShopify && rateLimitedCount > 0;
  const shopifyBlocked = isShopify && !shopifyRateLimited && blockedCount > 0;
  const shopifyNotice = shopifyRateLimited || shopifyBlocked;

  const rows: ReactNode[] = [];
  if (stoppedEarly) {
    rows.push(
      <Notice
        key="stopped"
        tone="bad"
        icon={<WarningIcon />}
        title={`This audit stopped early, after ${fmtInt(data.pageCount)} ${data.pageCount === 1 ? "page" : "pages"}`}
      >
        The results cover everything it crawled before it stopped. Run it again,
        or email{" "}
        <a className="o-link" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>{" "}
        if this keeps happening.
      </Notice>,
    );
  }
  if (shopifyRateLimited) {
    rows.push(
      <ShopifyRateLimitAlert
        key="shopify-429"
        projectId={projectId}
        audit={audit}
        rateLimitedCount={rateLimitedCount}
      />,
    );
  }
  if (shopifyBlocked) {
    rows.push(
      <ShopifyCrawlWarning key="shopify" projectId={projectId} audit={audit} />,
    );
  }
  if (!shopifyNotice && blockedCount > 0) {
    rows.push(
      <Notice
        key="blocked"
        icon={<ShieldWarningIcon />}
        title={
          audit.status === AuditStatus.Refused && rateLimitedCount === 0
            ? t(
                "This site's bot protection blocked our crawler",
                "此网站的自动访问防护拦截了抓取程序",
              )
            : `Bot protection blocked our crawler on ${fmtInt(blockedCount)} ${blockedCount === 1 ? "page" : "pages"}`
        }
      >
        <BotProtectionAdvice projectId={projectId} rendered={rendered} />
      </Notice>,
    );
  }
  if (!shopifyNotice && (rateLimitedCount > 0 || crawlStopped)) {
    rows.push(
      <Notice
        key="rate"
        icon={<ShieldWarningIcon />}
        title={
          crawlStopped
            ? t(
                "The crawl stopped early because of the site's rate limit",
                "因网站限制请求速率，抓取提前停止",
              )
            : `The site rate limited us on ${fmtInt(rateLimitedCount)} ${rateLimitedCount === 1 ? "page" : "pages"}`
        }
      >
        {crawlStopped
          ? "The site kept refusing pages, so some URLs were left unvisited and this report is incomplete. "
          : "Pages that answered 429 Too Many Requests couldn't be audited. "}
        Run it again after the limit resets, or ask the site owner to allow the{" "}
        <a
          className="o-link"
          href="https://openseo.so/docs/crawler"
          target="_blank"
          rel="noreferrer"
        >
          OpenSEO-Audit crawler
        </a>
        .
      </Notice>,
    );
  }
  if (hasShells) {
    rows.push(
      <Notice
        key="shells"
        icon={<FileCodeIcon />}
        title={t(
          "Some pages may need JavaScript to show their content",
          "部分页面可能需要 JavaScript 才能显示内容",
        )}
      >
        {rendered
          ? t(
              "They were still loading after rendering, so we couldn't check them.",
              "渲染后这些页面仍在加载，因此未能检查。",
            )
          : t(
              "Turn on Render JavaScript and run the audit again to check them.",
              "启用 JavaScript 渲染并重新运行审计来检查这些页面。",
            )}
      </Notice>,
    );
  }
  if (rendered && unreadCount > 0) {
    rows.push(
      <Notice
        key="unread"
        icon={<FileCodeIcon />}
        title={`We couldn't read ${fmtInt(unreadCount)} ${unreadCount === 1 ? "page" : "pages"}`}
      >
        {t(
          "To see them, open Pages and filter Crawl result by Failed.",
          "打开「页面」，再将「抓取结果」筛选为「失败」即可查看。",
        )}
      </Notice>,
    );
  }
  if (rows.length === 0) return null;
  return (
    <section
      className="o-panel o-thick o-cast o-notices"
      aria-label={t("Notes on this report", "报告说明")}
    >
      {rows}
    </section>
  );
}
