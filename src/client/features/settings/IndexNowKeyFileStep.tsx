import {
  CaretRightIcon,
  CheckCircleIcon,
  XCircleIcon,
  DownloadSimpleIcon,
  ArrowClockwiseIcon,
} from "@phosphor-icons/react";
import { Btn } from "@/client/components/optic";
import { SafeExternalLink } from "@/client/components/SafeExternalLink";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/client/components/ui/collapsible";
import { Step } from "@/client/features/every-app/Step";
import { useLocale } from "@/client/lib/locale";
import type { checkIndexNowKeyFiles } from "@/serverFunctions/indexnow";

type KeyFileHost = Awaited<
  ReturnType<typeof checkIndexNowKeyFiles>
>["hosts"][number];

const KEY_FILE_LABELS: Record<KeyFileHost["status"], [string, string]> = {
  found: ["Found", "已找到"],
  missing: ["Not found", "未找到"],
  wrong_content: ["Should contain only the key", "文件应仅包含密钥"],
  redirects: [
    "Redirects. The file must load at this address itself",
    "地址发生重定向。请确保能从此地址直接访问文件",
  ],
  moved: ["Redirects to another address", "重定向到其他地址"],
  unreachable: ["Couldn't reach this address", "无法访问此地址"],
  unknown: ["Couldn't check right now", "暂时无法检查"],
};

// A host that forwards to another one or doesn't load has no pages to
// submit, so it doesn't need the file.
const isUnused = (host: KeyFileHost) =>
  host.status === "moved" || host.status === "unreachable";

function downloadKeyFile(key: string) {
  const url = URL.createObjectURL(new Blob([key], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${key}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

export function IndexNowKeyFileStep({
  domain,
  indexNowKey,
  hosts,
  isChecking,
  onCheck,
}: {
  domain: string;
  indexNowKey: string;
  hosts: KeyFileHost[] | undefined;
  isChecking: boolean;
  onCheck: () => void;
}) {
  const { t } = useLocale();
  const used = hosts?.filter((host) => !isUnused(host)) ?? [];
  // Until the check answers, list both addresses without a status.
  const shown: { host: string; status?: KeyFileHost["status"] }[] = !hosts
    ? [{ host: domain }, { host: `www.${domain}` }]
    : used.length > 0
      ? used
      : hosts;
  const verified =
    used.length > 0 && used.every((host) => host.status === "found");

  return (
    <Step
      done={verified}
      title={
        verified
          ? t("Your key file is set up", "密钥文件已配置")
          : t("Add this key file to your site", "将此密钥文件添加到网站")
      }
    >
      {verified ? null : (
        <>
          <Btn
            size="sm"
            className="o-ws-fit"
            icon={<DownloadSimpleIcon aria-hidden />}
            onClick={() => downloadKeyFile(indexNowKey)}
          >
            {t("Download key file", "下载密钥文件")}
          </Btn>
          <p>
            {t(
              "Put it at the root of your site, so it opens at:",
              "将文件放在网站根目录，以便通过以下地址访问：",
            )}
          </p>
        </>
      )}
      <ul className="o-ws-keyfiles">
        {shown.map((host) => (
          <li key={host.host}>
            <SafeExternalLink
              url={`https://${host.host}/${indexNowKey}.txt`}
              label={`https://${host.host}/${indexNowKey}.txt`}
              className="o-ws-ext o-ws-mono"
            />
            {host.status ? <KeyFileStatus status={host.status} /> : null}
          </li>
        ))}
      </ul>
      <Btn
        size="sm"
        variant="quiet"
        className="o-ws-fit o-ws-tight"
        icon={<ArrowClockwiseIcon aria-hidden />}
        pending={isChecking}
        onClick={onCheck}
      >
        {t("Check again", "重新检查")}
      </Btn>
      {verified ? null : (
        <Collapsible>
          <CollapsibleTrigger className="o-ws-disclose">
            <CaretRightIcon aria-hidden />
            {t("How do I add a file to my site?", "如何向网站添加文件？")}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="o-ws-bullets o-ws-disclosed">
              <li>
                {t(
                  "Site built from code: put the file in the folder your site serves as-is, often called ",
                  "通过代码构建的网站：请将文件放入网站直接提供静态资源的目录，通常是 ",
                )}
                <code>public</code>
                {t(" or ", " 或 ")}
                <code>static</code>
                {t(".", "。")}
              </li>
              <li>
                {t(
                  "WordPress: upload it with your host's file manager or SFTP to the folder that holds ",
                  "WordPress：使用主机的文件管理器或 SFTP，把文件上传到存放 ",
                )}
                <code>wp-config.php</code>
                {t(
                  ". SEO plugins like Rank Math can also submit to IndexNow for you.",
                  " 的目录。你也可以使用 Rank Math 等 SEO 插件提交到 IndexNow。",
                )}
              </li>
              <li>
                {t(
                  "On Cloudflare: turn on Crawler Hints in Cloudflare's caching settings and it submits changed pages to IndexNow for you.",
                  "Cloudflare：在缓存设置中启用 Crawler Hints，即可将更新过的页面自动提交到 IndexNow。",
                )}
              </li>
              <li>
                {t(
                  "Website builders like Webflow, Shopify, Squarespace and Wix usually don't let you add files at the root. Check whether yours already supports IndexNow.",
                  "如果你使用 Webflow、Shopify、Squarespace 或 Wix 等建站工具，请检查平台是否已支持 IndexNow。这些工具通常无法在网站根目录中添加文件。",
                )}
              </li>
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </Step>
  );
}

function KeyFileStatus({ status }: { status: KeyFileHost["status"] }) {
  const { t } = useLocale();
  const problem =
    status === "missing" ||
    status === "wrong_content" ||
    status === "redirects";
  const Icon =
    status === "found" ? CheckCircleIcon : problem ? XCircleIcon : undefined;
  return (
    <span
      className="o-ws-keystatus"
      data-tone={status === "found" ? "ok" : problem ? "bad" : undefined}
    >
      {Icon ? <Icon aria-hidden /> : null}
      {t(...KEY_FILE_LABELS[status])}
    </span>
  );
}
