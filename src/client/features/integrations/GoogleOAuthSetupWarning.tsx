import { useLocale } from "@/client/lib/locale";
import { WarningIcon, InfoIcon } from "@phosphor-icons/react";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";

const EVERY_APP_GOOGLE_SETUP_URL =
  "https://everyapp.com/docs/providers/google#connect-accounts";

export function GoogleOAuthSetupWarning({
  integrationName,
  docsUrl,
}: {
  integrationName: string;
  docsUrl: string;
}) {
  const { t } = useLocale();
  if (isEveryAppClientAuthMode()) {
    // Google connects through the gateway, which holds the Google client;
    // OpenSEO holds none here (server/features/google/googleAccess.ts).
    return (
      <div className="o-ws-note">
        <InfoIcon aria-hidden />
        <div className="o-ws-note-text">
          <p>
            <b>
              {t(
                "Add Google to Every App first.",
                "请先将 Google 添加到 Every App。",
              )}
            </b>
            {t(
              " An owner or admin does this once: create a Google OAuth client with the redirect URI ",
              "请由所有者或管理员创建 Google OAuth 客户端，并设置重定向 URI ",
            )}
            <code>
              https://&lt;your gateway&gt;/connect/google-workspace/callback
            </code>
            {t(
              ", then paste its client ID and secret in Every App under Manage workspace → Providers, or run ",
              "，然后在 Every App 的「管理工作区 → 提供商」中填写客户端 ID 和密钥，也可以运行 ",
            )}
            <code>
              pnpm everyapp secret set GOOGLE_WORKSPACE_CLIENT_ID
              GOOGLE_WORKSPACE_CLIENT_SECRET
            </code>
            {t(
              `. Then connect ${integrationName} here.`,
              `。随后在此连接 ${integrationName}。`,
            )}
          </p>
          <p>
            <SafeExternalLink
              url={EVERY_APP_GOOGLE_SETUP_URL}
              label={t("How to add a provider", "如何添加提供商")}
              className="o-ws-ext"
            />
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="o-ws-note o-ws-note-warn">
      <WarningIcon aria-hidden />
      <div className="o-ws-note-text">
        <p>
          <b>
            {t(
              "Google OAuth client not configured.",
              "尚未配置 Google OAuth 客户端。",
            )}
          </b>
          {t(
            ` Add your Google client ID and secret to this OpenSEO deployment before connecting ${integrationName}.`,
            `请先在此 OpenSEO 部署中配置 Google 客户端 ID 和密钥，再连接 ${integrationName}。`,
          )}
        </p>
        <p>
          <SafeExternalLink
            url={docsUrl}
            label={t("Open setup guide", "查看配置指南")}
            className="o-ws-ext"
          />
        </p>
      </div>
    </div>
  );
}
