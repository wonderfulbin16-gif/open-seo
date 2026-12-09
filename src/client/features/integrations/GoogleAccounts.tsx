import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { CaretDownIcon, PlusIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { Btn, btnClass } from "@/client/components/optic";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { GSC_SELF_HOSTED_SETUP_DOCS_URL } from "@/shared/gsc";
import type { GooglePickerAccount } from "./GooglePropertyPicker";

type AccountsProps = {
  accounts: GooglePickerAccount[];
  provider: "gsc" | "ga4";
  loading: boolean;
  linking: boolean;
  saving: boolean;
  /** Where the account is switched or removed instead, behind Every App. */
  manageAccountsUrl: string | null;
  onReconnect: () => void;
  onRetry: () => void;
  onRemove: (account: GooglePickerAccount) => void;
};

export function accountLabel(
  account: GooglePickerAccount,
  t: ReturnType<typeof useLocale>["t"] = (english) => english,
) {
  const suffix = account.accountId.slice(-6);
  return (
    account.email ?? t(`Google account · ${suffix}`, `Google 账号 · ${suffix}`)
  );
}

export function accountStatus(
  account: GooglePickerAccount,
  provider: "gsc" | "ga4",
  t: ReturnType<typeof useLocale>["t"] = (english) => english,
) {
  if (account.requiresReconnect) return t("Connection expired", "连接已过期");
  if (account.unavailable) {
    return account.apiDisabled
      ? t("Search Console API isn't enabled", "尚未启用 Search Console API")
      : t("Couldn't load properties", "无法加载属性");
  }
  if (account.properties.length === 0) {
    return provider === "gsc"
      ? t("No websites found", "未找到网站")
      : t("No properties found", "未找到属性");
  }
  return null;
}

function needsAttention(account: GooglePickerAccount) {
  return account.requiresReconnect || Boolean(account.unavailable);
}

/**
 * The Google accounts under the property field. People rarely manage them,
 * so the list sits behind a one-line popover trigger. Accounts that need a
 * reconnect or retry stay in view, since they explain missing properties.
 * `inline` shows the whole list, for viewers who can only manage accounts.
 */
export function GoogleAccounts({
  inline,
  ...props
}: AccountsProps & { inline: boolean }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  if (inline) return <AccountList {...props} />;
  if (props.accounts.length === 0) return <AddAccountButton {...props} />;
  return (
    <div className="space-y-1">
      {props.loading
        ? null
        : props.accounts
            .filter(needsAttention)
            .map((account) => (
              <AccountRow
                key={account.accountId}
                {...props}
                account={account}
                onRemove={undefined}
              />
            ))}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              type="button"
              className={cn(btnClass("quiet", "sm"), "-ml-2.5 max-w-full")}
            />
          }
        >
          <span className="truncate">
            {props.accounts.length === 1
              ? accountLabel(props.accounts[0], t)
              : t(
                  `${props.accounts.length} Google accounts`,
                  `${props.accounts.length} 个 Google 账号`,
                )}
          </span>
          <CaretDownIcon className="size-3.5 shrink-0" />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80">
          <PopoverHeader>
            <PopoverTitle>{t("Google accounts", "Google 账号")}</PopoverTitle>
            <PopoverDescription>
              {t("Properties come from these accounts.", "属性来自以下账号。")}
            </PopoverDescription>
          </PopoverHeader>
          <AccountList
            {...props}
            onRemove={(account) => {
              setOpen(false);
              props.onRemove(account);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function AccountList(props: AccountsProps) {
  return (
    <div className="space-y-1">
      {props.accounts.map((account) => (
        <AccountRow
          key={account.accountId}
          {...props}
          account={account}
          onRemove={
            props.manageAccountsUrl ? undefined : () => props.onRemove(account)
          }
        />
      ))}
      <AddAccountButton {...props} />
    </div>
  );
}

function AddAccountButton({
  linking,
  saving,
  manageAccountsUrl,
  onReconnect,
}: Pick<
  AccountsProps,
  "linking" | "saving" | "manageAccountsUrl" | "onReconnect"
>) {
  const { t } = useLocale();
  if (manageAccountsUrl) {
    return (
      <div>
        <a
          href={manageAccountsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(btnClass("quiet", "sm"), "-ml-2.5")}
        >
          {t("Change Google account ↗", "更换 Google 账号 ↗")}
        </a>
      </div>
    );
  }
  return (
    <div>
      <Btn
        variant="quiet"
        size="sm"
        className="-ml-2.5"
        onClick={onReconnect}
        disabled={saving || linking}
        pending={linking}
        icon={<PlusIcon aria-hidden />}
      >
        {linking
          ? t("Opening Google…", "正在打开 Google…")
          : t("Add Google account", "添加 Google 账号")}
      </Btn>
    </div>
  );
}

function AccountRow({
  account,
  provider,
  loading,
  linking,
  saving,
  onReconnect,
  onRetry,
  onRemove,
}: Omit<AccountsProps, "accounts" | "onRemove"> & {
  account: GooglePickerAccount;
  onRemove?: () => void;
}) {
  const { t } = useLocale();
  const label = accountLabel(account, t);
  const status = loading ? null : accountStatus(account, provider, t);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
      <span className="min-w-0 break-all">
        {label}
        {status ? (
          <span className="text-muted-foreground"> · {status}</span>
        ) : null}
        {account.apiDisabled ? (
          <>
            {" "}
            <a
              href={`${GSC_SELF_HOSTED_SETUP_DOCS_URL}#troubleshooting`}
              target="_blank"
              rel="noopener noreferrer"
              className="o-ws-link"
            >
              {t("How to enable it ↗", "查看启用方法 ↗")}
            </a>
          </>
        ) : null}
      </span>
      <span className="flex shrink-0 items-center">
        {account.requiresReconnect ? (
          <Btn
            variant="quiet"
            size="sm"
            onClick={onReconnect}
            aria-label={t(`Reconnect ${label}`, `重新连接 ${label}`)}
            disabled={linking}
            aria-busy={linking}
          >
            {linking
              ? t("Opening Google…", "正在打开 Google…")
              : t("Reconnect", "重新连接")}
          </Btn>
        ) : account.unavailable ? (
          <Btn
            variant="quiet"
            size="sm"
            onClick={onRetry}
            aria-label={t(`Retry ${label}`, `重试 ${label}`)}
          >
            {t("Try again", "重试")}
          </Btn>
        ) : null}
        {onRemove ? (
          <Btn
            variant="quiet"
            size="sm"
            disabled={saving}
            onClick={onRemove}
            aria-label={t(`Remove ${label}`, `移除 ${label}`)}
          >
            {t("Remove", "移除")}
          </Btn>
        ) : null}
      </span>
    </div>
  );
}
