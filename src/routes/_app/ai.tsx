import { useLocale } from "@/client/lib/locale";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { everyAppAccountQueryOptions } from "@/client/features/every-app/everyAppAccountQueries";
import { z } from "zod";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { getClientAuthMode } from "@/lib/auth-mode";
import { captureClientEvent } from "@/client/lib/posthog";
import {
  agentUpdatePrompt,
  getAgentSetupPrompt,
} from "@/client/features/ai-mcp/agentSetupPrompt";
import { AgentList } from "@/client/features/ai-mcp/AgentList";
import { CopyButton } from "@/client/components/optic";
import {
  NavSeg,
  navLinkActive,
  Note,
  Row,
  Section,
  WorkspacePage,
} from "@/client/features/settings/optic/layout";
import { pageHead } from "@/client/lib/pageHead";

const DOCS_URL = "https://openseo.so/docs/agent-setup";

const COACH_DOCS_URL = "https://openseo.so/docs/skills/seo-coach";
const SKILLS = [
  [
    "seo-coach",
    "Explains where you stand and picks your next step.",
    "了解当前表现并选择下一步。",
  ],
  [
    "seo-project-setup",
    "Saves your goals, competitors, and key pages as shared context.",
    "将目标、竞争对手和重点页面保存为共享上下文。",
  ],
  [
    "seo-audit",
    "One-page site audit built around a single do-this-week action.",
    "生成单页网站审计报告，给出一项本周可执行的改进。",
  ],
  [
    "ai-visibility-audit",
    "Finds the few changes most likely to get you cited in AI answers.",
    "找出最有可能让你在 AI 回答中获得引用的改进。",
  ],
  [
    "ai-prompt-research",
    "Finds what people ask ChatGPT about your market and who gets cited.",
    "发现人们就你的市场向 ChatGPT 提出的常见问题，以及回答引用了谁。",
  ],
  [
    "keyword-research",
    "Finds keyword opportunities from a few seed topics.",
    "根据几个种子主题查找关键词机会。",
  ],
  [
    "keyword-clustering",
    "Groups keywords by intent and maps them to pages.",
    "按搜索意图给关键词分组，并将分组映射到页面。",
  ],
  [
    "competitive-landscape",
    "Maps who wins in your market and why.",
    "了解市场领先者及其领先原因。",
  ],
  [
    "competitor-analysis",
    "Studies one competitor's keywords, content, and backlinks.",
    "研究一个竞争对手的关键词、内容和外链。",
  ],
  [
    "link-prospecting",
    "Finds link prospects and drafts outreach.",
    "查找潜在外链来源并撰写联系草稿。",
  ],
  [
    "local-seo",
    "Audits a Google Business Profile and Maps visibility.",
    "审计 Google 商家信息及其在地图上的可见性。",
  ],
  [
    "seo-report",
    "Saves any of the above as a report on your Reports page.",
    "将以上任何一项结果保存到报告页面。",
  ],
];

const aiSearchSchema = z.object({
  // Active tab. Omitted for the default "setup" tab.
  tab: z.enum(["skills"]).optional().catch(undefined),
});

export const Route = createFileRoute("/_app/ai")({
  head: () => pageHead("Agent setup"),
  validateSearch: aiSearchSchema,
  component: AiPage,
});

const everyApp = getClientAuthMode() === "everyapp";

function AiPage() {
  const { t } = useLocale();
  const { tab = "setup" } = Route.useSearch();

  return (
    <WorkspacePage
      title={t("Agent setup", "AI 助手设置")}
      description={t(
        "The most powerful way to use OpenSEO is through the AI agent you already use. Set it up once, then ask it anything.",
        "可以在常用的 AI 助手中使用 OpenSEO。完成一次设置后，即可向助手提问。",
      )}
      nav={
        <NavSeg label={t("Agent setup sections", "AI 助手设置栏目")}>
          <Link
            to="/ai"
            search={{}}
            replace
            activeOptions={{ exact: true, includeSearch: true }}
            activeProps={navLinkActive}
          >
            {t("Set up your agent", "设置 AI 助手")}
          </Link>
          <Link
            to="/ai"
            search={{ tab: "skills" }}
            replace
            activeOptions={{ exact: true, includeSearch: true }}
            activeProps={navLinkActive}
          >
            {t("Skills", "技能")}
          </Link>
        </NavSeg>
      }
    >
      {tab === "skills" ? (
        <SkillsList />
      ) : everyApp ? (
        <EveryAppAgentSetup />
      ) : (
        <AgentSetup />
      )}
    </WorkspacePage>
  );
}

function CoachTip() {
  const { t } = useLocale();
  return (
    <p className="o-ws-foot-note">
      {t("Once connected, ask your agent to use", "连接后，请让 AI 助手使用")}{" "}
      <a
        href={COACH_DOCS_URL}
        target="_blank"
        rel="noreferrer"
        className="o-ws-link"
      >
        SEO Coach
      </a>{" "}
      {t("to help you choose what to do next.", "来确定下一步。")}
    </p>
  );
}

function AgentSetup() {
  const { t } = useLocale();
  const origin = window.location.origin;
  const mcpUrl = `${origin}/mcp`;
  const prompt = getAgentSetupPrompt(origin);
  return (
    <>
      <Section
        title={t("Connect your agent", "连接 AI 助手")}
        description={t(
          "Paste the setup prompt into your agent to connect OpenSEO and install its SEO skills. It will guide you through any manual steps.",
          "将设置提示词粘贴到 AI 助手，连接 OpenSEO 并安装 SEO 技能。需要手动操作时，助手会引导你完成。",
        )}
        footer={<CoachTip />}
      >
        <div className="o-ws-agent-setup">
          <AgentList />
          <div className="o-ws-agent-actions">
            <CopyButton
              variant="primary"
              size="lg"
              value={prompt}
              label={t("Copy setup prompt", "复制设置提示词")}
              successMessage={t("Setup prompt copied", "已复制设置提示词")}
              onCopy={() => captureClientEvent("mcp:setup_prompt_copy")}
            />
            <a
              href={`${DOCS_URL}#set-up-your-agent`}
              target="_blank"
              rel="noreferrer"
              className="o-btn o-btn-quiet"
            >
              {t("Setup instructions", "设置说明")}
              <ArrowUpRightIcon aria-hidden />
            </a>
          </div>
        </div>
      </Section>

      <Section
        title={t("Update your skills", "更新技能")}
        description={t(
          "Already connected? Paste the update prompt into your agent to get the latest OpenSEO skills while preserving your connection settings and personal edits.",
          "已经连接？将更新提示词粘贴到 AI 助手，获取最新的 OpenSEO 技能，连接设置和个人修改会保留。",
        )}
      >
        <div className="o-ws-agent-actions o-ws-agent-update">
          <CopyButton
            size="md"
            value={agentUpdatePrompt}
            label={t("Copy update prompt", "复制更新提示词")}
            successMessage={t("Update prompt copied", "已复制更新提示词")}
            onCopy={() => captureClientEvent("mcp:update_prompt_copy")}
          />
          <a
            href={`${DOCS_URL}#update-your-skills`}
            target="_blank"
            rel="noreferrer"
            className="o-btn o-btn-quiet"
          >
            {t("Update instructions", "更新说明")}
            <ArrowUpRightIcon aria-hidden />
          </a>
        </div>
      </Section>

      <Section title={t("Connection details", "连接详情")}>
        <Row label={t("MCP server URL", "MCP 服务器网址")}>
          <div className="o-ws-url">
            <code>{mcpUrl}</code>
            <CopyButton
              value={mcpUrl}
              successMessage={t("MCP URL copied", "已复制 MCP 网址")}
              label={t("Copy MCP URL", "复制 MCP 网址")}
              variant="quiet"
              iconOnly
              onCopy={() => captureClientEvent("mcp:setup_url_copy")}
            />
          </div>
        </Row>
        {getClientAuthMode() === "cloudflare_access" ? (
          <div className="o-ws-row-note">
            <Note>
              {t(
                "This instance is behind Cloudflare Access, so MCP clients connect through Managed OAuth on your Access application. If a client gets a login page instead of connecting, check that Managed OAuth is on.",
                "此实例受 Cloudflare Access 保护。MCP 客户端通过 Access 应用的托管 OAuth 连接。如果客户端无法连接且收到登录页面，请检查托管 OAuth 是否启用。",
              )}{" "}
              <a
                href="https://github.com/every-app/open-seo/blob/main/docs/SELF_HOSTING_CLOUDFLARE_OPERATIONS.md#through-cloudflare-access"
                target="_blank"
                rel="noreferrer"
              >
                {t("Setup guide", "设置指南")}
              </a>
            </Note>
          </div>
        ) : null}
      </Section>
    </>
  );
}

function SkillsList() {
  const { t } = useLocale();
  return (
    <Section
      title={t("Skills", "技能")}
      count={SKILLS.length}
      description={
        <>
          {everyApp ? (
            <>
              {t("Install them with", "运行以下命令安装技能：")}{" "}
              <code>npx skills add every-app/open-seo</code>
              {t(".", "。")}
            </>
          ) : (
            t("The setup prompt installs these.", "设置提示词会安装这些技能。")
          )}{" "}
          {t(
            "Run one by name when you want a full report instead of a quick answer.",
            "需要完整报告时，可通过名称运行相应技能。",
          )}
        </>
      }
      flush
    >
      <ul className="o-ws-skills">
        {SKILLS.map(([name, blurb, chineseBlurb]) => (
          <li key={name}>
            <a
              href={`https://openseo.so/docs/skills/${name}`}
              target="_blank"
              rel="noreferrer"
            >
              <code>/{name}</code>
              <span>{t(blurb, chineseBlurb)}</span>
              <ArrowUpRightIcon aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const EVERY_APP_SKILLS_COMMAND = "npx skills add every-app/open-seo";

/**
 * Behind Every App the agent connects to the gateway's MCP address, which
 * covers every app on it; OpenSEO serves no MCP of its own here. The skills
 * install on their own.
 */
function EveryAppAgentSetup() {
  const { t } = useLocale();
  const gatewayUrl = useQuery(everyAppAccountQueryOptions()).data?.gatewayUrl;
  return (
    <>
      <Section
        title={t(
          "Connect your agent to Every App",
          "将 AI 助手连接到 Every App",
        )}
        description={t(
          "Every App has one address for your agent, and it covers OpenSEO and your other apps. Connect it once.",
          "一个 Every App 地址即可将 AI 助手连接到 OpenSEO 和你的其他应用，只需连接一次。",
        )}
      >
        {gatewayUrl ? (
          <Row label={t("MCP server URL", "MCP 服务器网址")}>
            <div className="o-ws-url">
              <code>{gatewayUrl}/mcp</code>
              <CopyButton
                value={`${gatewayUrl}/mcp`}
                successMessage={t("MCP URL copied", "已复制 MCP 网址")}
                label={t("Copy MCP URL", "复制 MCP 网址")}
                variant="quiet"
                iconOnly
              />
            </div>
          </Row>
        ) : null}
      </Section>

      <Section
        title={t("Install the SEO skills", "安装 SEO 技能")}
        description={t(
          "Run this in a terminal to add OpenSEO's skills to your agent. They use OpenSEO through your Every App connection.",
          "在终端运行此命令，为 AI 助手安装 OpenSEO 技能。这些技能通过 Every App 连接使用 OpenSEO。",
        )}
        footer={<CoachTip />}
      >
        <Row label={t("Command", "命令")}>
          <div className="o-ws-url">
            <code>{EVERY_APP_SKILLS_COMMAND}</code>
            <CopyButton
              value={EVERY_APP_SKILLS_COMMAND}
              successMessage={t("Command copied", "已复制命令")}
              label={t("Copy command", "复制命令")}
              variant="quiet"
              iconOnly
            />
          </div>
        </Row>
      </Section>
    </>
  );
}
