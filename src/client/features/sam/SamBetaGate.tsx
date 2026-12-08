import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import { SparkleIcon } from "@phosphor-icons/react";
import { SamGate } from "./SamScreens";

/**
 * Shown on the chat route until the user opts into Sam. Sam is the OpenSEO
 * MCP plus skills wrapped in an in-app chat; the agents people already use
 * run that same toolset with a more mature harness, so the primary action
 * points there and Sam is the explicit fallback.
 */
export function SamBetaGate({ onContinue }: { onContinue: () => void }) {
  const { t } = useLocale();
  return (
    <SamGate
      icon={SparkleIcon}
      title={t("Sam is in beta", "SAM 处于测试阶段")}
      actions={
        <>
          <Link className="o-btn o-btn-primary" to="/ai">
            {t("Set up your agent", "配置你的智能体")}
          </Link>
          <button
            type="button"
            className="o-btn o-btn-quiet"
            onClick={onContinue}
          >
            {t("Use Sam anyway", "继续使用 SAM")}
          </button>
        </>
      }
    >
      <p>
        {t(
          "Sam is the OpenSEO MCP and skills wrapped in a chat window. The agent you already use, like Claude Code, ChatGPT, Grok Bot, or Hermes, runs that same toolset on a much more capable harness. We recommend using OpenSEO there.",
          "SAM 在聊天窗口中提供 OpenSEO MCP 和技能。Claude Code、ChatGPT、Grok Bot 或 Hermes 等智能体可以通过功能更丰富的环境使用同一套工具。我们建议在这些智能体中使用 OpenSEO。",
        )}
      </p>
      <p>
        {t(
          "You can still use Sam, but it is early and has rough edges.",
          "你仍可使用 SAM，部分功能仍在完善中。",
        )}
      </p>
    </SamGate>
  );
}
