import { useLocale } from "@/client/lib/locale";
import type { ReactNode } from "react";
import { PackageIcon } from "@phosphor-icons/react";
import { CopyButton } from "@/client/components/optic";
import type { BtnVariant } from "@/client/components/optic/Button";

export const AGENT_SETUP_DOCS_URL = "https://openseo.so/docs/agent-setup";

export const AGENT_SETUP_DESCRIPTION =
  "Paste this prompt into your agent to automatically configure OpenSEO for you.";

export const AGENT_SETUP_DESCRIPTION_ZH =
  "将此提示词粘贴到 AI 助手中，它会自动为你配置 OpenSEO。";

export function AgentSetupPanel({
  prompt,
  onCopy,
  copyVariant = "primary",
  actions,
  children,
}: {
  prompt: string;
  onCopy?: () => void;
  copyVariant?: BtnVariant;
  /** Buttons shown side by side under the copy button, e.g. one-click installs. */
  actions?: ReactNode;
  /** Shown under the copy button, e.g. what to do after copying. */
  children?: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <>
      <div className="o-ob-plugin">
        <div className="o-ob-plugin-head">
          <span className="o-ob-plugin-ic">
            <PackageIcon aria-hidden />
          </span>
          <div>
            <p className="o-ob-plugin-name">
              {t("OpenSEO plugin", "OpenSEO 插件")}
            </p>
            <p className="o-ob-plugin-meta">
              {t("MCP connection + SEO skills", "MCP 连接与 SEO 技能")}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <CopyButton
            variant={copyVariant}
            size="lg"
            className="w-full"
            value={prompt}
            label={t("Copy setup prompt", "复制设置提示词")}
            successMessage={t("Setup prompt copied", "已复制设置提示词")}
            onCopy={onCopy}
          />
          {actions ? (
            <div className="o-ob-plugin-actions">{actions}</div>
          ) : null}
        </div>
        {children}
      </div>
      <div className="o-ob-manual">
        <a
          href={AGENT_SETUP_DOCS_URL}
          target="_blank"
          rel="noreferrer"
          className="o-auth-link o-auth-link-quiet"
        >
          {t("Manual setup", "手动设置")}
        </a>
      </div>
    </>
  );
}
