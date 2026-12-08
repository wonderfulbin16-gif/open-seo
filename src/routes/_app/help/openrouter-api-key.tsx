import { createFileRoute } from "@tanstack/react-router";
import {
  CommandBlock,
  helpLinkClassName,
  SecretHelpPage,
} from "@/client/features/help/SecretHelpPage";
import { useLocale } from "@/client/lib/locale";
import { pageHead } from "@/client/lib/pageHead";

const OPENROUTER_KEYS_URL = "https://openrouter.ai/settings/keys";

export const Route = createFileRoute("/_app/help/openrouter-api-key")({
  head: () => pageHead("OpenRouter API key"),
  component: OpenrouterApiKeyHelpPage,
});

function OpenrouterApiKeyHelpPage() {
  const { t } = useLocale();
  const accountStep = (
    <li>
      {t("Create an account at ", "在 ")}
      <a
        className={helpLinkClassName}
        href="https://openrouter.ai"
        target="_blank"
        rel="noreferrer"
      >
        openrouter.ai
      </a>
      {t(
        " and add credits (pay-as-you-go, like DataForSEO).",
        " 创建账号并充值，服务与 DataForSEO 类似，按用量计费。",
      )}
    </li>
  );
  const keyStep = (
    <li>
      {t("Go to ", "打开 ")}
      <a
        className={helpLinkClassName}
        href={OPENROUTER_KEYS_URL}
        target="_blank"
        rel="noreferrer"
      >
        OpenRouter API Keys
      </a>
      {t(' and click "Create API Key".', "，点击「Create API Key」。")}
    </li>
  );
  return (
    <SecretHelpPage
      title={t("Set up your OpenRouter API key", "配置 OpenRouter API 密钥")}
      intro={
        <>
          {t("OpenSEO needs the ", "使用 SAM 等 AI 功能前，请配置 ")}
          <code>OPENROUTER_API_KEY</code>
          {t(
            " secret before AI features like SAM, the in-app SEO agent, can run. It is optional — everything else in OpenSEO works without it.",
            "。这项配置仅用于 AI 功能。",
          )}
        </>
      }
      everyAppIntro={t(
        "SAM, prompt suggestions and website research run on OpenRouter. On Every App the gateway holds the key once, for every app.",
        "SAM、提示词建议和网站研究由 OpenRouter 提供支持。使用 Every App 时，网关集中管理各应用共用的密钥。",
      )}
      secretName="OPENROUTER_API_KEY"
      steps={
        <>
          {accountStep}
          {keyStep}
          <li>
            {t("Save the key as the ", "将密钥保存为环境中的 ")}
            <code>OPENROUTER_API_KEY</code>
            {t(" secret in your environment:", " 机密变量。")}
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                {t("Docker self-hosting: ", "Docker 自托管使用 ")}
                <code>.env</code>
              </li>
              <li>
                {t(
                  "Cloudflare: set it in the Workers UI (see below)",
                  "Cloudflare 可在 Workers 界面中配置。具体步骤见下方。",
                )}
              </li>
              <li>
                {t("Local development: ", "本地开发使用 ")}
                <code>.env.local</code>
              </li>
            </ul>
          </li>
          <li>{t("Restart OpenSEO.", "重启 OpenSEO。")}</li>
        </>
      }
      everyAppSteps={
        <>
          {accountStep}
          {keyStep}
          <li>
            {t(
              "An owner or admin runs this from the Every App checkout and pastes the key:",
              "由所有者或管理员在 Every App 的源码目录中运行以下命令，再粘贴密钥。",
            )}
            <CommandBlock command="pnpm everyapp secret set OPENROUTER_API_KEY" />
          </li>
          <li>{t("Reload OpenSEO.", "刷新 OpenSEO。")}</li>
        </>
      }
      dashboardPasteStep={t(
        "Paste your OpenRouter API key and save.",
        "粘贴 OpenRouter API 密钥并保存。",
      )}
      terminalPromptHint={t(
        "Paste your OpenRouter API key when prompted.",
        "出现提示时，粘贴 OpenRouter API 密钥。",
      )}
    />
  );
}
