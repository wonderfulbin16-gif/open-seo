import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import {
  ArrowSquareOutIcon,
  ShieldWarningIcon,
  WrenchIcon,
} from "@phosphor-icons/react";
import { Spinner } from "@/client/components/optic";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { SamGate } from "./SamScreens";

export function SamSetupGate({
  errorMessage,
  isRefetching,
  onRetry,
}: {
  errorMessage: string | null;
  isRefetching: boolean;
  onRetry: () => void;
}) {
  const { t } = useLocale();
  return (
    <SamGate
      icon={WrenchIcon}
      tone="warn"
      title={t("Turn on AI features", "启用 AI 功能")}
      actions={
        <>
          <button
            type="button"
            className="o-btn o-btn-primary"
            disabled={isRefetching}
            onClick={onRetry}
          >
            {isRefetching ? <Spinner size="xs" /> : null}
            {t("Confirm API key", "验证 API 密钥")}
          </button>
          <a
            className="o-btn o-btn-secondary"
            href="https://openrouter.ai/settings/keys"
            target="_blank"
            rel="noreferrer"
          >
            {t("Open OpenRouter keys", "打开 OpenRouter 密钥页面")}
            <ArrowSquareOutIcon aria-hidden />
          </a>
        </>
      }
    >
      {isEveryAppClientAuthMode() ? (
        <p>
          {t(
            "SAM, OpenSEO's in-app AI agent, uses OpenRouter through your Every App gateway. An admin creates a key on OpenRouter and sets it on the gateway with",
            "OpenSEO 的内置 AI 智能体 SAM 通过 Every App 网关使用 OpenRouter。管理员在 OpenRouter 创建密钥后，通过以下命令在网关配置",
          )}{" "}
          <code>pnpm everyapp secret set OPENROUTER_API_KEY</code>
          {t(", then confirms here.", "，然后在此确认。")}
        </p>
      ) : (
        <p>
          {t(
            "SAM, OpenSEO's in-app AI agent, needs an OpenRouter API key. Create a key on OpenRouter, set it as the",
            "OpenSEO 的内置 AI 智能体 SAM 需要 OpenRouter API 密钥。请先在 OpenRouter 创建密钥，并将其设为",
          )}{" "}
          <code>OPENROUTER_API_KEY</code>{" "}
          {t(
            "environment variable, restart OpenSEO, then confirm here.",
            "环境变量，重启 OpenSEO，然后在此确认。",
          )}
        </p>
      )}
      <p className="o-sam-gate-note">
        {t(
          "Step-by-step instructions for every deployment are in the",
          "各种部署方式的配置步骤见",
        )}{" "}
        <Link to="/help/openrouter-api-key">
          {t("OpenRouter API key setup guide", "OpenRouter API 密钥配置指南")}
        </Link>
        {t(".", "。")}
      </p>
      {errorMessage ? (
        <div className="o-notice" role="alert">
          <ShieldWarningIcon aria-hidden />
          <span>{errorMessage}</span>
        </div>
      ) : null}
    </SamGate>
  );
}
