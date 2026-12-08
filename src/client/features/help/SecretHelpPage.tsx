import type { ReactNode } from "react";
import { CopyButton } from "@/client/components/optic";
import {
  Section,
  WorkspacePage,
} from "@/client/features/settings/optic/layout";
import { useLocale } from "@/client/lib/locale";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";

export const helpLinkClassName = "o-ws-link";

/** A terminal command with a copy button on its centre line. */
export function CommandBlock({ command }: { command: string }) {
  const { t } = useLocale();

  return (
    <div className="o-ws-cmd">
      <pre>
        <code>{command}</code>
      </pre>
      <CopyButton
        value={command}
        successMessage={t("Command copied", "已复制命令")}
        label={t("Copy command", "复制命令")}
        variant="quiet"
        iconOnly
      />
    </div>
  );
}

/**
 * Instructions for setting one secret: the self-hosting steps, or on Every
 * App the steps for the gateway, which holds the key for every app.
 */
export function SecretHelpPage({
  title,
  intro,
  everyAppIntro,
  secretName,
  steps,
  everyAppSteps,
  dashboardPasteStep,
  terminalPromptHint,
}: {
  title: string;
  intro: ReactNode;
  /** The intro on Every App, where the gateway holds the key. */
  everyAppIntro: ReactNode;
  secretName: string;
  /** The `<li>` items of the "Steps" card. */
  steps: ReactNode;
  /** The `<li>` items of the "Steps" card on Every App. */
  everyAppSteps: ReactNode;
  dashboardPasteStep: ReactNode;
  terminalPromptHint: ReactNode;
}) {
  const { t } = useLocale();
  const everyApp = isEveryAppClientAuthMode();
  return (
    <WorkspacePage title={title} description={everyApp ? everyAppIntro : intro}>
      <Section
        title={t("Get the key", "获取密钥")}
        description={
          everyApp
            ? t(
                "Not an owner or admin? Send this page to one.",
                "请联系所有者或管理员配置密钥，并将此页面发给对方。",
              )
            : undefined
        }
      >
        <ol className="o-ws-steps o-ws-help-steps">
          {everyApp ? everyAppSteps : steps}
        </ol>
      </Section>

      {everyApp ? null : (
        <Section
          title={t(
            "Add it to Cloudflare Workers",
            "在 Cloudflare Workers 中添加密钥",
          )}
        >
          <ol className="o-ws-steps o-ws-help-steps">
            <li>
              {t("In Cloudflare, go to ", "在 Cloudflare 中，打开 ")}
              <code>Compute</code> → <code>Workers &amp; Pages</code>
              {t(
                " and open your OpenSEO Worker.",
                "，然后打开你的 OpenSEO Worker。",
              )}
            </li>
            <li>
              {t("Open ", "打开 ")}
              <code>Settings</code>
              {t(".", "。")}
            </li>
            <li>
              {t("Go to ", "进入 ")}
              <code>Variables &amp; Secrets</code>
              {t(" and add a new secret named ", "，新增一个名为 ")}
              <code>{secretName}</code>
              {t(".", " 的机密变量。")}
            </li>
            <li>{dashboardPasteStep}</li>
          </ol>
          <div className="o-ws-help-alt">
            <p>
              {t(
                "Or set the same secret from your terminal:",
                "也可以在终端中设置此密钥。",
              )}
            </p>
            <CommandBlock command={`npx wrangler secret put ${secretName}`} />
            <p className="o-ws-faint">{terminalPromptHint}</p>
          </div>
        </Section>
      )}
    </WorkspacePage>
  );
}
