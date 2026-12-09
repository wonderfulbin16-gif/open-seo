import { useLocale } from "@/client/lib/locale";
import { Btn, btnClass } from "@/client/components/optic";
import { Note } from "@/client/features/settings/optic/layout";
import type { GooglePickerAccount } from "./GooglePropertyPicker";

export function GscPropertySetupHelp({
  accounts,
}: {
  accounts: GooglePickerAccount[];
}) {
  const { t } = useLocale();
  return (
    <Note>
      <h2 className="font-medium">
        {t("We couldn’t find your website", "找不到你的网站")}
      </h2>
      <p className="break-words">
        {t("We checked", "已检查")}{" "}
        {accounts
          .map(
            (account) =>
              account.email ??
              `Google account · ${account.accountId.slice(-6)}`,
          )
          .join(", ")}
        .
      </p>
      <p>
        {t(
          "Add your site to Search Console, or ask whoever manages it to give",
          "请将网站添加到 Search Console，或请管理员授予",
        )}
        {accounts.length === 1
          ? t(" this account", "此账号")
          : t(" one of these accounts", "下方任一账号")}{" "}
        {t("access.", "访问权限。")}
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <a
          href="https://search.google.com/search-console"
          target="_blank"
          rel="noopener noreferrer"
          className="o-ws-link"
        >
          {t("Open Search Console ↗", "打开 Search Console ↗")}
        </a>
        <a
          href="https://openseo.so/blogs/google-search-console-setup"
          target="_blank"
          rel="noopener noreferrer"
          className="o-ws-link"
        >
          {t("Setup guide", "配置指南")}
        </a>
      </div>
    </Note>
  );
}

/**
 * With no website to choose, refreshing is the way forward, and switching
 * accounts the alternative. Viewers who can only manage accounts switch them
 * in the account list instead.
 */
export function GscSetupActions({
  busy,
  linking,
  manageAccountsUrl,
  canSwitchAccount,
  onRetry,
  onReconnect,
}: {
  busy: boolean;
  linking: boolean;
  /** Where the account is switched instead, behind Every App. */
  manageAccountsUrl: string | null;
  canSwitchAccount: boolean;
  onRetry: () => void;
  onReconnect: () => void;
}) {
  const { t } = useLocale();
  return (
    <>
      <Btn variant="primary" size="sm" onClick={onRetry} disabled={busy}>
        {t("Refresh", "刷新")}
      </Btn>
      {!canSwitchAccount ? null : manageAccountsUrl ? (
        <a
          href={manageAccountsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={btnClass("quiet", "sm")}
        >
          {t("Use a different Google account ↗", "使用其他 Google 账号 ↗")}
        </a>
      ) : (
        <Btn
          variant="quiet"
          size="sm"
          onClick={onReconnect}
          disabled={busy}
          pending={linking}
        >
          {linking
            ? t("Opening Google…", "正在打开 Google…")
            : t("Use a different Google account", "使用其他 Google 账号")}
        </Btn>
      )}
    </>
  );
}

export function hasNoGscWebsites(
  accounts: GooglePickerAccount[],
  loading: boolean,
  error: boolean,
) {
  return (
    !loading &&
    !error &&
    accounts.length > 0 &&
    accounts.every(
      (account) =>
        !account.requiresReconnect &&
        !account.unavailable &&
        account.properties.length === 0,
    )
  );
}
