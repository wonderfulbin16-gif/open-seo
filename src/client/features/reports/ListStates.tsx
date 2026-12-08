import { useLocale } from "@/client/lib/locale";
import { Link } from "@tanstack/react-router";
import {
  CopyIcon,
  LayoutIcon,
  ChatCenteredTextIcon,
  PlugIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Panel, PanelHead, Spinner } from "@/client/components/optic";
import { copyText } from "@/client/lib/clipboard";

/** Prompts that make an agent write and save a report. */
const PROMPTS = [
  {
    text: "Audit my site and save the findings as a report",
    note: "SEO audit",
    textZh: "审计我的网站并将发现保存为报告",
    noteZh: "SEO 审计",
  },
  {
    text: "Compare my site with my biggest competitor and save a report",
    note: "Competitor analysis",
    textZh: "对比我的网站和最主要的竞争对手，并保存报告",
    noteZh: "竞争对手分析",
  },
  {
    text: "Find keywords I could rank for and save a report",
    note: "Keyword research",
    textZh: "找出我的网站有机会获得排名的关键词，并保存报告",
    noteZh: "关键词研究",
  },
];

const GHOST_TITLES = [58, 44, 66, 38, 52];

/** The list's shape while it loads, so nothing jumps when it arrives. */
export function ReportsLoading() {
  const { t } = useLocale();
  return (
    <Panel className="o-results">
      <PanelHead title={t("All reports", "全部报告")} />
      <div className="o-load-line o-rp-load" role="status">
        <Spinner />
        <span>{t("Loading reports", "正在加载报告")}</span>
      </div>
      <div className="o-tbl o-skeleton o-rp-ghost" aria-hidden>
        {GHOST_TITLES.map((width, index) => (
          <div key={index} className="o-row">
            <span className="o-cell o-rp-title">
              <span className="o-ghost" style={{ width: 16, height: 16 }} />
              <span className="o-ghost" style={{ width: `${width}%` }} />
            </span>
            <span className="o-cell">
              <span className="o-ghost" style={{ width: 96 }} />
            </span>
            <span className="o-cell o-rp-ghost-by">
              <span className="o-ghost" style={{ width: 88 }} />
            </span>
            <span className="o-cell">
              <span
                className="o-ghost"
                style={{ width: 64, marginLeft: "auto" }}
              />
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/** No reports yet: how they get here, and the prompts that make one. */
export function ReportsStart({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const copy = async (text: string) => {
    try {
      await copyText(text);
      toast.success(
        t(
          "Prompt copied. Paste it into your agent.",
          "已复制提示词，可粘贴给你的智能体。",
        ),
      );
    } catch {
      toast.error(t("Couldn't copy to the clipboard", "无法复制到剪贴板"));
    }
  };
  return (
    <div className="o-start o-rp-start">
      <section className="o-panel o-thick o-cast" aria-labelledby="ask-title">
        <div className="o-sub-head">
          <h2 className="o-sub-title o-rp-sub" id="ask-title">
            {t("Ask your agent for a report", "请你的智能体生成报告")}
          </h2>
        </div>
        <ul className="o-tiles">
          {PROMPTS.map((prompt) => (
            <li key={prompt.text}>
              <button
                type="button"
                className="o-tile o-rp-prompt"
                title={t("Copy this prompt", "复制此提示词")}
                onClick={() => void copy(t(prompt.text, prompt.textZh))}
              >
                <ChatCenteredTextIcon aria-hidden />
                <span className="o-tile-main">
                  <b>{t(prompt.text, prompt.textZh)}</b>
                  <small>{t(prompt.note, prompt.noteZh)}</small>
                </span>
                <CopyIcon className="o-rp-copy" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section
        className="o-panel o-thick o-cast o-rp-connect"
        aria-labelledby="connect-title"
      >
        <div className="o-sub-head">
          <h2 className="o-sub-title o-rp-sub" id="connect-title">
            <PlugIcon aria-hidden />
            {t("Connect your agent", "连接你的智能体")}
          </h2>
        </div>
        <p className="o-rp-lede">
          {t(
            "Reports come from the agent you already use, like Claude Code, Codex or ChatGPT, once it is connected to OpenSEO.",
            "将 Claude Code、Codex 或 ChatGPT 等常用智能体连接到 OpenSEO 后，就能让它生成报告。",
          )}
        </p>
        <div className="o-rp-actions">
          <Link className="o-btn o-btn-primary" to="/ai">
            {t("Set up your agent", "配置你的智能体")}
          </Link>
        </div>
        <div className="o-rp-aside">
          <h3 className="o-sub-title o-rp-sub">
            <LayoutIcon aria-hidden />
            {t("Templates", "模板")}
          </h3>
          <p className="o-rp-lede">
            {t(
              "For reports you send often, a template tells the agent who it is for, which sections it has and how it sounds.",
              "模板可指定常用报告的受众、章节和行文风格，供智能体使用。",
            )}
          </p>
          <div className="o-rp-actions">
            <Link
              className="o-btn o-btn-secondary o-sm"
              to="/p/$projectId/reports/templates"
              params={{ projectId }}
            >
              {t("Create a template", "创建模板")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
