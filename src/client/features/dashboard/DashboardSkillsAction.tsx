import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CopyButton } from "@/client/components/optic";
import { ONE_CLICK_INSTALLS } from "@/client/features/ai-mcp/agentInstalls";
import { useLocale } from "@/client/lib/locale";
import { captureClientEvent } from "@/client/lib/posthog";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import { listMcpConnections } from "@/serverFunctions/mcp-connections";

export function DashboardSkillsAction({ domain }: { domain: string | null }) {
  const { t } = useLocale();
  const connections = useQuery({
    queryKey: ["mcpConnections"],
    queryFn: () => listMcpConnections(),
    enabled: usesBetterAuthClient(),
  });
  const grants = connections.data ?? [];
  const chats = ONE_CLICK_INSTALLS.filter(({ agent }) =>
    grants.some((grant) => grant.webChat === agent),
  );
  const site = domain ? ` for ${domain}` : "";
  const prompt = t(
    `Check whether I have the OpenSEO skills set up in this agent. If not, walk me through installing them using https://openseo.so/docs/skills/setup. Then recommend the single most useful OpenSEO skill to try first${site} and show me how to run it.`,
    `请检查这个 AI 助手是否配置了 OpenSEO 技能。如果没有，请按 https://openseo.so/docs/skills/setup 指导我安装。然后推荐${domain ? `适用于 ${domain} 的` : ""}一个最值得先试用的技能，并告诉我如何运行。`,
  );

  return (
    <div className="o-dash-action o-wide">
      <p>
        {t(
          "Skills guide your agent through complete SEO workflows and save results as reports. ",
          "技能可引导 AI 助手完成整套 SEO 工作流程，并将结果保存为报告。",
        )}
        {chats.length > 0
          ? t(
              "Open a chat to check your skills setup and pick one to try.",
              "打开对话检查技能配置，然后选一个试用。",
            )
          : t(
              "Paste this prompt into your agent to check your skills setup and pick one to try.",
              "将此提示词粘贴到 AI 助手，检查技能配置后选一个试用。",
            )}
      </p>
      <pre className="o-dash-prompt">{prompt}</pre>
      <div className="o-dash-action-row">
        {chats.map(({ agent, name, newChatUrl, Icon }) => (
          <a
            key={agent}
            className={
              chats.length === 1
                ? "o-btn o-btn-primary o-sm"
                : "o-btn o-btn-secondary o-sm"
            }
            href={newChatUrl(prompt)}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              captureClientEvent("dashboard:skills_open_in_agent_click", {
                agent,
              })
            }
          >
            <Icon aria-hidden />
            {t(`Open in ${name}`, `在 ${name} 中打开`)}
          </a>
        ))}
        <CopyButton
          value={prompt}
          label={t("Copy prompt", "复制提示词")}
          successMessage={t("Prompt copied", "已复制提示词")}
          variant={chats.length === 0 ? "primary" : "secondary"}
          onCopy={() => captureClientEvent("dashboard:skills_prompt_copy")}
        />
        <Link
          to="/ai"
          search={{ tab: "skills" }}
          className="o-btn o-btn-quiet o-sm"
        >
          {t("Browse skills", "浏览技能")}
        </Link>
      </div>
    </div>
  );
}
