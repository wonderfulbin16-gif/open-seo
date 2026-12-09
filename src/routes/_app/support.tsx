import { useLocale } from "@/client/lib/locale";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowUpRightIcon,
  GithubLogoIcon,
  EnvelopeSimpleIcon,
  ChatsIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { CopyButton, Panel } from "@/client/components/optic";
import { WorkspacePage } from "@/client/features/settings/optic/layout";
import { SUPPORT_EMAIL } from "@/client/lib/support";
import { pageHead } from "@/client/lib/pageHead";

const DISCORD_URL = "https://discord.gg/c9uGs3cFXr";
const GITHUB_URL = "https://github.com/every-app/open-seo";

export const Route = createFileRoute("/_app/support")({
  head: () => pageHead("Help & Community"),
  component: SupportPage,
});

function SupportPage() {
  const { t } = useLocale();
  return (
    <WorkspacePage
      title={t("Help & Community", "帮助与社区")}
      description={t(
        "We're super open to feedback and want to learn how you work, so we can make OpenSEO better.",
        "我们欢迎反馈，也希望了解你的工作方式，以便继续改进 OpenSEO。",
      )}
    >
      <div className="o-ws-channels">
        <Channel
          icon={<EnvelopeSimpleIcon aria-hidden />}
          title={t("Email", "邮箱")}
          description={t(
            "Send ideas, problems, questions, or feedback directly.",
            "通过邮件直接发送想法、问题或反馈。",
          )}
          action={
            <CopyButton
              value={SUPPORT_EMAIL}
              label={SUPPORT_EMAIL}
              successMessage={t("Email copied to clipboard", "已复制邮箱地址")}
              size="md"
            />
          }
        />
        <Channel
          icon={<ChatsIcon aria-hidden />}
          title="Discord"
          description={t(
            "Ask for help, share ideas and learn from the community.",
            "向社区求助、分享想法并交流经验。",
          )}
          href={DISCORD_URL}
          cta={t("Join the Discord", "加入 Discord")}
        />
        <Channel
          icon={<GithubLogoIcon aria-hidden />}
          title={t("GitHub Issues", "GitHub 问题反馈")}
          description={t(
            "Report bugs or request features on GitHub.",
            "在 GitHub 上报告错误或提出功能建议。",
          )}
          href={`${GITHUB_URL}/issues`}
          cta={t("Open an issue", "提交问题")}
        />
      </div>
    </WorkspacePage>
  );
}

/** One way to reach us: what it's for, then the one action. */
function Channel({
  icon,
  title,
  description,
  action,
  href,
  cta,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  href?: string;
  cta?: string;
}) {
  return (
    <Panel className="o-ws-channel" as="article">
      <span className="o-ws-channel-ic">{icon}</span>
      <h2 className="o-panel-title">{title}</h2>
      <p>{description}</p>
      <div className="o-ws-channel-act">
        {href ? (
          <a
            className="o-btn o-btn-secondary"
            href={href}
            target="_blank"
            rel="noreferrer"
          >
            {cta}
            <ArrowUpRightIcon aria-hidden />
          </a>
        ) : (
          action
        )}
      </div>
    </Panel>
  );
}
