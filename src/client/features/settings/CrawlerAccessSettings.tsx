import { useLocale } from "@/client/lib/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { TrashIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Btn,
  ConfirmAction,
  DataGrid,
  type GridColumn,
} from "@/client/components/optic";
import {
  CrawlerAccessForm,
  crawlerCredentialsQueryKey,
} from "@/client/features/crawler-access/CrawlerAccessForm";
import {
  deleteCrawlerCredential,
  listCrawlerCredentials,
} from "@/serverFunctions/crawlerAccess";
import { isCrawlerAccessExpired } from "@/shared/crawler-access";
import { LoadError, Section } from "./optic/layout";

const formatDate = (value: string) => new Date(value).toLocaleDateString();

type Credential = Awaited<ReturnType<typeof listCrawlerCredentials>>[number];

function crawlerColumns(
  t: ReturnType<typeof useLocale>["t"],
): GridColumn<Credential>[] {
  return [
    {
      id: "host",
      header: t("Domain", "域名"),
      width: "minmax(180px, 1fr)",
      cell: (credential) => (
        <span className="o-ws-mono">{credential.host}</span>
      ),
    },
    {
      id: "type",
      header: t("Type", "类型"),
      width: "150px",
      hideBelow: 560,
      cell: () => (
        <span className="o-ws-muted">
          {t("Shopify signature", "Shopify 签名")}
        </span>
      ),
    },
    {
      id: "added",
      header: t("Added", "添加时间"),
      width: "110px",
      hideBelow: 640,
      cell: (credential) => (
        <span className="o-ws-muted">{formatDate(credential.createdAt)}</span>
      ),
    },
    {
      id: "expires",
      header: t("Expires", "到期时间"),
      width: "150px",
      cell: (credential) =>
        isCrawlerAccessExpired(credential.expiresAt) ? (
          <span className="o-ws-status" data-tone="bad">
            {t("Expired", "已过期")}
            {credential.expiresAt ? ` ${formatDate(credential.expiresAt)}` : ""}
          </span>
        ) : (
          <span className="o-ws-muted">
            {credential.expiresAt
              ? formatDate(credential.expiresAt)
              : t("Unknown", "未知")}
          </span>
        ),
    },
  ];
}

/**
 * Shopify crawler-access signatures saved on this project. The audit crawler
 * replays them per host, and other projects in the organization that audit
 * the same host pick them up too.
 */
export function CrawlerAccessSettings({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [removing, setRemoving] = useState<Credential | null>(null);

  const credentialsQuery = useQuery({
    queryKey: crawlerCredentialsQueryKey,
    queryFn: () => listCrawlerCredentials(),
    select: (rows) => rows.filter((row) => row.projectId === projectId),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCrawlerCredential({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: crawlerCredentialsQueryKey,
      });
      setRemoving(null);
      toast.success(t("Crawler access removed", "已移除爬虫访问权限"));
    },
  });

  const credentials = credentialsQuery.data ?? [];
  const hasBody =
    isAdding || credentialsQuery.isError || credentials.length > 0;

  return (
    <Section
      title="Shopify"
      description={t(
        "Let the audit crawler through Shopify's bot protection.",
        "允许审计爬虫通过 Shopify 的机器人防护。",
      )}
      actions={
        <Btn size="sm" onClick={() => setIsAdding((value) => !value)}>
          {isAdding ? t("Cancel", "取消") : t("Connect", "连接")}
        </Btn>
      }
      flush
    >
      {hasBody ? (
        <>
          {isAdding ? (
            <div className="o-ws-shopify-form">
              <p className="o-ws-muted">
                {t(
                  "Paste the signature you created in Shopify admin under Online Store → Preferences → Crawler access. Every audit of that domain in your organization sends it with each request.",
                  "请粘贴在 Shopify 后台「在线商店 → 偏好设置 → 爬虫访问」中创建的签名。你的组织审计该域名时，每次请求都会附带此签名。",
                )}
              </p>
              <CrawlerAccessForm
                projectId={projectId}
                initialHost=""
                onSaved={() => setIsAdding(false)}
              />
            </div>
          ) : null}
          {credentialsQuery.isError ? (
            <LoadError
              error={credentialsQuery.error}
              fallback={t(
                "We couldn't load your crawler access.",
                "无法加载爬虫访问设置。",
              )}
              onRetry={() => void credentialsQuery.refetch()}
              retrying={credentialsQuery.isFetching}
            />
          ) : credentials.length > 0 ? (
            <DataGrid
              label={t("Shopify crawler access", "Shopify 爬虫访问")}
              columns={crawlerColumns(t)}
              rows={credentials}
              getRowId={(credential) => credential.id}
              actionsWidth="48px"
              rowActions={(credential) => (
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm o-icon-btn"
                  aria-label={t(
                    `Remove crawler access for ${credential.host}`,
                    `移除 ${credential.host} 的爬虫访问权限`,
                  )}
                  title={t("Remove", "移除")}
                  disabled={deleteMutation.isPending}
                  onClick={() => setRemoving(credential)}
                >
                  <TrashIcon aria-hidden />
                </button>
              )}
            />
          ) : null}
        </>
      ) : null}
      {removing ? (
        <ConfirmAction
          title={t(
            `Remove crawler access for ${removing.host}?`,
            `移除 ${removing.host} 的爬虫访问权限？`,
          )}
          confirmLabel={t("Remove", "移除")}
          pending={deleteMutation.isPending}
          onClose={() => setRemoving(null)}
          onConfirm={() => deleteMutation.mutate(removing.id)}
        >
          {t(
            `Audits of ${removing.host} stop sending this signature, so Shopify may block the crawler again.`,
            `审计 ${removing.host} 时将停止发送此签名，Shopify 可能会再次阻止爬虫。`,
          )}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}
