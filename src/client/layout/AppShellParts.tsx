import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  WarningIcon,
  ArrowSquareOutIcon,
  InfoIcon,
} from "@phosphor-icons/react";
import { useLocale } from "@/client/lib/locale";
import { AppBanner } from "@/client/layout/AppBanner";
import { dataforseoHelpLinkOptions } from "@/client/navigation/items";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { Btn, btnClass, GlassDialog } from "@/client/components/optic";

function SeoApiStatusBanners({
  shouldShowSeoApiWarning,
  seoApiKeyStatusError,
}: {
  shouldShowSeoApiWarning: boolean;
  seoApiKeyStatusError: boolean;
}) {
  const { t } = useLocale();
  const icon = <WarningIcon className="size-4 shrink-0" />;
  const helpLink = (
    <Link {...dataforseoHelpLinkOptions} className="o-ws-link">
      {t("help page", "帮助页面")}
    </Link>
  );
  return (
    <>
      {shouldShowSeoApiWarning ? (
        <AppBanner variant="warning" icon={icon}>
          {isEveryAppClientAuthMode() ? (
            <>
              {t(
                "DataForSEO isn't set up on your Every App gateway yet. An owner or admin sets it with ",
                "你的 Every App 网关尚未配置 DataForSEO。请由所有者或管理员执行 ",
              )}
              <code>pnpm everyapp secret set DATAFORSEO_API_KEY</code>
              {t(", or ", "，或改用 ")}
              <code>TREG_API_TOKEN</code>
              {t(
                " to use treg instead. Steps on the ",
                " 接入 treg。配置步骤见",
              )}
              {helpLink}
              {t(".", "。")}
            </>
          ) : (
            <>
              {t(
                "Setup needed: add your DataForSEO API key to use OpenSEO features. See the quick steps on the ",
                "请先添加 DataForSEO API 密钥，再使用 OpenSEO 的数据功能。配置步骤见",
              )}
              {helpLink}
              {t(".", "。")}
            </>
          )}
        </AppBanner>
      ) : null}

      {seoApiKeyStatusError ? (
        <AppBanner variant="info" icon={icon}>
          {t(
            "We could not verify your DataForSEO setup. If features are not working, check the setup steps on the ",
            "无法验证 DataForSEO 配置。如有功能无法使用，请查看配置步骤，详见",
          )}
          {helpLink}
          {t(".", "。")}
        </AppBanner>
      ) : null}
    </>
  );
}

const DOCKER_MOVE_URL =
  "https://github.com/every-app/open-seo/blob/main/docs/SELF_HOSTING_DOCKER.md#move-from-the-old-docker-image";
const DOCKER_MOVE_DISMISSED_KEY = "openseo:docker-move-dismissed";

// The old single-container Docker image builds the app at startup with this
// flag set (deploy/docker/Dockerfile), so only its users see the notice.
function LegacyDockerBanner() {
  const { t } = useLocale();
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DOCKER_MOVE_DISMISSED_KEY) === "1",
  );
  if (import.meta.env.VITE_OPENSEO_LEGACY_DOCKER !== "true" || dismissed) {
    return null;
  }
  return (
    <AppBanner variant="info" icon={<InfoIcon className="size-4 shrink-0" />}>
      {t(
        "A new OpenSEO Docker setup starts in seconds and supports accounts. This image keeps getting updates, and moving keeps your data.",
        "新版 OpenSEO Docker 部署支持账户，几秒即可启动。当前镜像会继续更新，迁移也会保留你的数据。",
      )}{" "}
      <a
        href={DOCKER_MOVE_URL}
        target="_blank"
        rel="noreferrer"
        className="o-ws-link"
      >
        {t("How to move", "迁移指南")}
      </a>{" "}
      ·{" "}
      <button
        type="button"
        className="o-ws-link"
        onClick={() => {
          localStorage.setItem(DOCKER_MOVE_DISMISSED_KEY, "1");
          setDismissed(true);
        }}
      >
        {t("Dismiss", "关闭")}
      </button>
    </AppBanner>
  );
}

function MissingSeoSetupModal({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  const everyApp = isEveryAppClientAuthMode();
  return (
    <GlassDialog
      closeButton
      className="[--o-dialog-title-h:32px]"
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-warning/20 text-warning">
            <WarningIcon className="size-4" aria-hidden />
          </span>
          {everyApp
            ? t("DataForSEO isn't set up yet", "尚未配置 DataForSEO")
            : t("One quick setup step", "开始前还需一步配置")}
        </span>
      }
      description={
        everyApp ? (
          <>
            {t(
              "An owner or admin sets it on your Every App gateway with ",
              "请由所有者或管理员在 Every App 网关执行 ",
            )}
            <code>pnpm everyapp secret set DATAFORSEO_API_KEY</code>
            {t(", or ", "，或改用 ")}
            <code>TREG_API_TOKEN</code>
            {t(" to use treg instead.", " 接入 treg。")}
          </>
        ) : (
          t(
            "Add your DataForSEO API key to start using OpenSEO.",
            "添加 DataForSEO API 密钥后，即可使用 OpenSEO 的数据功能。",
          )
        )
      }
      actions={
        <>
          <Btn variant="quiet" onClick={onClose}>
            {t("Dismiss", "关闭")}
          </Btn>
          <Link
            {...dataforseoHelpLinkOptions}
            onClick={onClose}
            className={btnClass("primary")}
          >
            {t("Open setup guide", "查看配置指南")}
            <ArrowSquareOutIcon aria-hidden />
          </Link>
        </>
      }
    />
  );
}

export { LegacyDockerBanner, MissingSeoSetupModal, SeoApiStatusBanners };
