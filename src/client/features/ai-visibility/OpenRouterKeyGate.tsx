import { useLocale } from "@/client/lib/locale";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { KeyIcon } from "@phosphor-icons/react";
import { Btn, btnClass, Panel } from "@/client/components/optic";
import { QueryError } from "@/client/components/QueryState";
import { useSamAccess } from "@/client/features/sam/useSamAccess";

/**
 * AI visibility setup researches the brand and suggests prompts through
 * OpenRouter, so a self-hosted install without a key would only fail after
 * the user starts research. Ask for the key first (hosted always has one).
 */
export function OpenRouterKeyGate({
  projectId,
  children,
}: {
  projectId: string;
  children: ReactNode;
}) {
  const { t } = useLocale();
  const access = useSamAccess(projectId);
  if (access.status === "ready") return children;
  if (access.status === "checking") return null;
  if (access.status === "error")
    return (
      <QueryError
        error={access.error}
        fallback={t(
          "Could not check the OpenRouter API key.",
          "无法验证 OpenRouter API 密钥。",
        )}
        onRetry={access.onRetry}
        isRetrying={access.isRetrying}
      />
    );
  return (
    <div className="grid min-h-[calc(100dvh-8rem)] place-items-center">
      <Panel as="div" className="o-setup">
        <span className="o-setup-ic o-warn">
          <KeyIcon aria-hidden />
        </span>
        <h2 className="o-setup-heading">
          {t("Add an OpenRouter API key", "添加 OpenRouter API 密钥")}
        </h2>
        <p className="o-setup-lede">
          {t(
            "AI visibility uses OpenRouter to research your brand and suggest the prompts worth tracking, so you don't have to write them yourself. The tracking results, what ChatGPT and other AI engines actually answer, come from your DataForSEO account.",
            "AI 可见性通过 OpenRouter 研究你的品牌，并推荐值得跟踪的提示词。ChatGPT 等 AI 引擎的实际回答由你的 DataForSEO 账号提供。",
          )}
        </p>
        <p className="o-setup-lede">
          {t(
            "Create a key on OpenRouter, set it as",
            "在 OpenRouter 创建密钥，并将其配置为",
          )}{" "}
          <code>OPENROUTER_API_KEY</code>, restart OpenSEO, then confirm here.
          The{" "}
          <Link to="/help/openrouter-api-key">
            {t("OpenRouter API key setup guide", "OpenRouter API 密钥设置指南")}
          </Link>{" "}
          has the steps for each deployment.
        </p>
        <div className="o-setup-actions mt-5">
          <Btn
            variant="primary"
            size="lg"
            pending={access.isRefetching}
            onClick={access.onRetry}
          >
            {t("Confirm API Key", "确认 API 密钥")}
          </Btn>
          <a
            href="https://openrouter.ai/settings/keys"
            target="_blank"
            rel="noreferrer"
            className={btnClass("secondary", "lg")}
          >
            {t("Open OpenRouter Keys", "打开 OpenRouter 密钥管理")}
          </a>
        </div>
      </Panel>
    </div>
  );
}
