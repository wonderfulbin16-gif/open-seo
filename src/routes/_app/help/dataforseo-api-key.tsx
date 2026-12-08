import { createFileRoute } from "@tanstack/react-router";
import {
  CommandBlock,
  helpLinkClassName,
  SecretHelpPage,
} from "@/client/features/help/SecretHelpPage";
import { useLocale } from "@/client/lib/locale";
import { pageHead } from "@/client/lib/pageHead";

const DATAFORSEO_API_ACCESS_URL = "https://app.dataforseo.com/api-access";
const TREG_URL = "https://treg.to";

export const Route = createFileRoute("/_app/help/dataforseo-api-key")({
  head: () => pageHead("DataForSEO API key"),
  component: DataforseoApiKeyHelpPage,
});

function DataforseoApiKeyHelpPage() {
  const { t } = useLocale();
  const requestStep = (
    <li>
      {t("Go to ", "打开 ")}
      <a
        className={helpLinkClassName}
        href={DATAFORSEO_API_ACCESS_URL}
        target="_blank"
        rel="noreferrer"
      >
        DataForSEO API Access
      </a>
      {t(
        " and request API credentials by email.",
        "，申请通过电子邮件获取 API 凭据。",
      )}
    </li>
  );
  const encodeStep = (
    <li>
      {t(
        "Base64 encode your DataForSEO login and API password in this format:",
        "按以下格式对 DataForSEO 登录账号和 API 密码进行 Base64 编码。",
      )}
      <CommandBlock command="printf '%s' 'YOUR_LOGIN:YOUR_PASSWORD' | base64" />
    </li>
  );
  return (
    <SecretHelpPage
      title={t("Set up your DataForSEO API key", "配置 DataForSEO API 密钥")}
      intro={
        <>
          {t(
            "OpenSEO needs the ",
            "在 OpenSEO 中查询关键词、域名和其他 SEO 数据前，请配置 ",
          )}
          <code>DATAFORSEO_API_KEY</code>
          {t(
            " secret before keyword, domain, and SEO data workflows can run.",
            "。",
          )}
        </>
      }
      everyAppIntro={t(
        "OpenSEO's keyword, domain, backlink and rank data comes from DataForSEO. On Every App the gateway holds the key once, for every app.",
        "OpenSEO 的关键词、域名、反向链接和排名数据来自 DataForSEO。使用 Every App 时，网关集中管理各应用共用的密钥。",
      )}
      secretName="DATAFORSEO_API_KEY"
      steps={
        <>
          {requestStep}
          {encodeStep}
          <li>
            {t("Save the output as the ", "将命令输出保存为环境中的 ")}
            <code>DATAFORSEO_API_KEY</code>
            {t(" secret in your environment.", " 机密变量。")}
          </li>
        </>
      }
      everyAppSteps={
        <>
          {requestStep}
          {encodeStep}
          <li>
            {t(
              "An owner or admin runs this from the Every App checkout and pastes the value:",
              "由所有者或管理员在 Every App 的源码目录中运行以下命令，再粘贴密钥值。",
            )}
            <CommandBlock command="pnpm everyapp secret set DATAFORSEO_API_KEY" />
          </li>
          <li>
            {t(
              "Reload OpenSEO: it uses the key on its next request.",
              "刷新 OpenSEO，下一次请求会使用此密钥。",
            )}
          </li>
          <li>
            {t(
              "No DataForSEO account? Create a team at ",
              "没有 DataForSEO 账号？可以在 ",
            )}
            <a
              className={helpLinkClassName}
              href={TREG_URL}
              target="_blank"
              rel="noreferrer"
            >
              treg
            </a>
            {t(
              ", which sells DataForSEO calls from a prepaid balance, and set its API token instead:",
              " 创建团队，预充值后按次调用 DataForSEO，并使用 treg API 令牌。",
            )}
            <CommandBlock command="pnpm everyapp secret set TREG_API_TOKEN" />
          </li>
        </>
      }
      dashboardPasteStep={t(
        "Paste the base64 value from the terminal command above and save.",
        "粘贴上面命令生成的 Base64 值并保存。",
      )}
      terminalPromptHint={
        <>
          {t("Use the base64 value of ", "出现提示时，粘贴 ")}
          <code>login:password</code>
          {t(" when prompted.", " 的 Base64 编码结果。")}
        </>
      }
    />
  );
}
