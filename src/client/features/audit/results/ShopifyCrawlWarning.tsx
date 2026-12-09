import { useLocale } from "@/client/lib/locale";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ArrowClockwiseIcon,
  ShieldWarningIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import {
  CrawlerAccessForm,
  CrawlerAccessSetupHint,
  useCrawlerAccessNeedsSetup,
  crawlerCredentialsQueryKey,
  saveCrawlerCredentialMutationKey,
} from "@/client/features/crawler-access/CrawlerAccessForm";
import { Spinner } from "@/client/components/optic";
import type { AuditResultsData } from "@/client/features/audit/results/types";
import { useRerunAudit } from "@/client/features/audit/results/useRerunAudit";
import { extractHostname } from "@/client/features/audit/shared";
import { Notice } from "@/client/features/audit/display";
import { listCrawlerCredentials } from "@/serverFunctions/crawlerAccess";
import {
  SHOPIFY_CRAWLER_ACCESS_DOC_URL,
  isCrawlerAccessExpired,
} from "@/shared/crawler-access";

/**
 * Shown instead of the generic bot-protection notice when a Shopify
 * storefront blocked the crawl without rate limiting it (429s get
 * ShopifyRateLimitAlert). Shopify's own fix is a crawler-access signature the
 * merchant creates in admin, so the report asks for it first.
 *
 * The setup steps only show while the domain has no usable signature. Once
 * one is saved they collapse to a single line with the re-run button. Where
 * CRAWLER_ACCESS_SECRET is optional (Every App and self-hosts), the notice
 * says to set it first when it isn't: a signature created too early only runs
 * down its expiry.
 */
export function ShopifyCrawlWarning({
  projectId,
  audit,
}: {
  projectId: string;
  audit: AuditResultsData["audit"];
}) {
  const { t } = useLocale();
  const host = extractHostname(audit.startUrl);
  const usedCredentialId = audit.config.crawlerCredentialId;

  const credentialsQuery = useQuery({
    queryKey: crawlerCredentialsQueryKey,
    queryFn: () => listCrawlerCredentials(),
  });
  const canStoreCrawlerAccess = !useCrawlerAccessNeedsSetup(projectId);
  // A recorded credential id names the signature this crawl used, whatever
  // else is stored for the host on another project. If that one has expired
  // since (possibly mid-crawl), expiry is the explanation. Without a recorded
  // id, an expired row for the host is why the crawl went out unsigned.
  const expiredCredential = credentialsQuery.data?.find(
    (credential) =>
      (usedCredentialId
        ? credential.id === usedCredentialId
        : credential.host === host) &&
      isCrawlerAccessExpired(credential.expiresAt),
  );
  // Several projects can hold a live signature for this host; the one this
  // crawl used decides whether the crawl was signed.
  const liveCredentials = (credentialsQuery.data ?? []).filter(
    (credential) =>
      credential.host === host && !isCrawlerAccessExpired(credential.expiresAt),
  );
  const liveCredential =
    liveCredentials.find((credential) => credential.id === usedCredentialId) ??
    liveCredentials[0];
  // A re-run started mid-save would resolve the old signature, or none.
  const isSaving =
    useIsMutating({ mutationKey: saveCrawlerCredentialMutationKey }) > 0;

  const rerunMutation = useRerunAudit({
    projectId,
    audit,
    renderJavaScript: audit.config.renderJavaScript === true,
  });

  const rerunButton = (
    <button
      type="button"
      className="o-btn o-btn-secondary o-sm"
      disabled={rerunMutation.isPending || isSaving}
      onClick={() => rerunMutation.mutate()}
    >
      {rerunMutation.isPending ? (
        <Spinner size="xs" />
      ) : (
        <ArrowClockwiseIcon aria-hidden />
      )}
      {t("Run again", "重新运行")}
    </button>
  );

  // Until the list loads we can't tell which state applies; don't flash the
  // setup steps at someone who already has a signature.
  if (credentialsQuery.isPending) return null;

  if (liveCredential) {
    const signedAndStillLimited = liveCredential.id === usedCredentialId;
    return signedAndStillLimited ? (
      <Notice
        icon={<ShieldWarningIcon />}
        title={t(
          "Shopify limited this crawl despite your signature",
          "Shopify 已限制此次抓取，尽管使用了签名",
        )}
        actions={rerunButton}
      >
        To check that it was created for <code>{host}</code>, paste it again in{" "}
        <Link
          className="o-link"
          to="/p/$projectId/settings/integrations"
          params={{ projectId }}
        >
          {t("Project settings", "项目设置")}
        </Link>
        . If it was, Shopify is still throttling this store: run the audit again
        later or with fewer pages.
      </Notice>
    ) : (
      <Notice
        tone="ok"
        icon={<ShieldCheckIcon />}
        title={
          <>
            Crawler access is saved for <code>{host}</code>
          </>
        }
        actions={rerunButton}
      >
        {t(
          "Run the audit again to crawl with it.",
          "重新运行审计以使用此签名抓取。",
        )}
      </Notice>
    );
  }

  const setupHint = canStoreCrawlerAccess ? null : (
    <p>
      {t(
        "A signature can't be saved here until crawler access is set up.",
        "请先设置抓取授权，再在这里保存签名。",
      )}{" "}
      <CrawlerAccessSetupHint />
    </p>
  );

  return (
    <Notice
      icon={<ShieldWarningIcon />}
      title={
        expiredCredential?.expiresAt
          ? t(
              "Your Shopify signature for this store has expired",
              "此商店的 Shopify 签名已过期",
            )
          : t("Shopify limited this crawl", "Shopify 限制了此次抓取")
      }
      actions={
        <>
          {rerunButton}
          <a
            className="o-btn o-btn-quiet o-sm"
            href={SHOPIFY_CRAWLER_ACCESS_DOC_URL}
            target="_blank"
            rel="noreferrer"
          >
            {t("Shopify's crawler access guide", "Shopify 抓取授权指南")}
          </a>
        </>
      }
    >
      {expiredCredential?.expiresAt ? (
        <p>
          It ran out on{" "}
          {new Date(expiredCredential.expiresAt).toLocaleDateString()}, so
          requests after that went out unsigned and Shopify limited them.
          {canStoreCrawlerAccess
            ? " Signatures can't be renewed: create a fresh one in Shopify admin and paste it below to replace the stored values."
            : null}
        </p>
      ) : (
        <p>
          {t(
            "Shopify rate-limits crawlers it hasn't authorized, so parts of this report are missing.",
            "Shopify 会限制未授权抓取程序的请求速率，所以此报告缺少部分内容。",
          )}
          {canStoreCrawlerAccess
            ? " If you own this store, authorizing OpenSEO takes about a minute."
            : null}
        </p>
      )}
      {setupHint}
      {canStoreCrawlerAccess ? (
        <>
          <ol className="o-steps-list">
            <li>
              {t(
                "In Shopify admin, go to Online Store → Preferences → Crawler access and click Create signature.",
                "在 Shopify 管理后台，前往「在线商店 → 偏好设置 → 抓取授权」，点击「创建签名」。",
              )}
            </li>
            <li>
              {t("Pick the domain ", "选择域名 ")}
              <code>{host}</code> and an expiry (up to 3 months).
            </li>
            <li>{t("Paste the two values below.", "在下方粘贴这两个值。")}</li>
          </ol>
          <div className="o-crawler-form">
            {/* Keyed by host: the report stays mounted when the audit changes. */}
            <CrawlerAccessForm
              key={host}
              projectId={projectId}
              initialHost={host}
              lockHost
            />
          </div>
        </>
      ) : null}
    </Notice>
  );
}
