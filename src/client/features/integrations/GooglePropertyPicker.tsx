import { useLocale } from "@/client/lib/locale";
import {
  GscPropertySetupHelp,
  GscSetupActions,
  hasNoGscWebsites,
} from "./GscPropertySetupHelp";
import { GoogleAccounts, accountLabel, accountStatus } from "./GoogleAccounts";
import { GoogleAccountRemovalDialog } from "@/client/features/integrations/GoogleAccountRemovalDialog";
import { Btn, Spinner } from "@/client/components/optic";
import { QueryError } from "@/client/components/QueryState";
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from "@/client/components/ui/combobox";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { everyAppAccountQueryOptions } from "@/client/features/every-app/everyAppAccountQueries";

const GSC_SETUP_GUIDE_URL =
  "https://openseo.so/blogs/google-search-console-setup";

export type GooglePickerSelection = { accountId: string; propertyId: string };
type Property = {
  id: string;
  name: string;
  detail?: string;
  selectable: boolean;
  isSelected?: boolean;
};
export type GooglePickerAccount = {
  accountId: string;
  email: string | null;
  requiresReconnect: boolean;
  unavailable?: boolean;
  apiDisabled?: boolean;
  properties: Property[];
};
/** One property in the combobox, tagged with the account it belongs to. */
type PropertyOption = GooglePickerSelection & Property;
/** One account's properties: the combobox groups options by account. */
type PropertyGroup = {
  accountId: string;
  label: string;
  items: PropertyOption[];
};

function matchesProperty(option: PropertyOption, query: string) {
  return `${option.name} ${option.detail ?? ""} ${option.id}`
    .toLowerCase()
    .includes(query.trim().toLowerCase());
}

export function GooglePropertyPicker({
  provider,
  readOnly = false,
  loading,
  linking = false,
  error,
  accounts,
  selection,
  onSelect,
  onSave,
  saving,
  saveLabel = "Save property",
  onRetry,
  onReconnect,
  actions,
  renderActions,
}: {
  provider: "gsc" | "ga4";
  readOnly?: boolean;
  loading: boolean;
  linking?: boolean;
  error: boolean;
  accounts: GooglePickerAccount[];
  selection: GooglePickerSelection | null;
  onSelect: (selection: GooglePickerSelection | null) => void;
  onSave: () => void;
  saving: boolean;
  saveLabel?: string;
  onRetry: () => void;
  onReconnect: () => void;
  /** The host's own actions, after the picker's (Cancel, Dismiss). */
  actions?: ReactNode;
  /**
   * Lays out the actions in the host's own footer instead. `save` is null
   * when there is nothing to save, so no save button should show.
   */
  renderActions?: (save: { disabled: boolean } | null) => ReactNode;
}) {
  const { t } = useLocale();
  const [removing, setRemoving] = useState<GooglePickerAccount | null>(null);
  // Behind Every App the gateway holds the member's one Google connection,
  // and its connect page sends a member who has one straight back. Switching
  // or removing that account happens on the gateway's accounts page.
  const gatewayUrl = useQuery(everyAppAccountQueryOptions()).data?.gatewayUrl;
  const manageAccountsUrl =
    gatewayUrl && accounts.length > 0
      ? `${gatewayUrl}/connections/accounts`
      : null;
  // Expired and unreachable accounts have no properties, so they only appear
  // in the accounts list below, where their reconnect and retry actions live.
  const groups: PropertyGroup[] = accounts
    .filter((account) => account.properties.length > 0)
    .map((account) => ({
      accountId: account.accountId,
      label: accountLabel(account),
      items: account.properties.map((property) => ({
        ...property,
        accountId: account.accountId,
        propertyId: property.id,
      })),
    }));
  const options = groups.flatMap((group) => group.items);
  const selected =
    options.find(
      (option) =>
        option.accountId === selection?.accountId &&
        option.propertyId === selection?.propertyId,
    ) ?? null;
  const canSave = Boolean(selected?.selectable) && !loading && !error;
  const emptyGsc =
    provider === "gsc" && hasNoGscWebsites(accounts, loading, error);
  // One row of actions, the way forward first. Saving only shows while
  // there is a property to choose; with no website, Refresh leads instead.
  const showSave = !readOnly && !loading && !error && options.length > 0;
  const setupActions = emptyGsc ? (
    <GscSetupActions
      busy={saving || linking}
      linking={linking}
      manageAccountsUrl={manageAccountsUrl}
      canSwitchAccount={!readOnly}
      onRetry={onRetry}
      onReconnect={onReconnect}
    />
  ) : null;
  return (
    <div className="space-y-4">
      {removing ? (
        <GoogleAccountRemovalDialog
          provider={provider}
          accountId={removing.accountId}
          label={accountLabel(removing)}
          onClose={() => setRemoving(null)}
          onRemoved={() => {
            if (selection?.accountId === removing.accountId) onSelect(null);
            setRemoving(null);
          }}
        />
      ) : null}
      {emptyGsc ? <GscPropertySetupHelp accounts={accounts} /> : null}
      {!emptyGsc || readOnly ? (
        <div className="space-y-4">
          {readOnly ? (
            <p className="text-sm font-medium">
              {t("Manage Google accounts", "管理 Google 账号")}
            </p>
          ) : (
            <div>
              <p className="mb-2 text-sm font-medium">
                {t("Choose property", "选择属性")}
              </p>
              {loading ? (
                <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner label={t("Loading properties…", "正在加载属性…")} />
                  <span aria-hidden>
                    {t("Loading properties…", "正在加载属性…")}
                  </span>
                </span>
              ) : error ? (
                <QueryError
                  fallback={t("Couldn't load properties.", "无法加载属性。")}
                  onRetry={onRetry}
                />
              ) : (
                <Combobox
                  items={groups}
                  value={selected}
                  itemToStringLabel={(option) => option.name}
                  isItemEqualToValue={(option, value) =>
                    option.accountId === value.accountId &&
                    option.propertyId === value.propertyId
                  }
                  filter={matchesProperty}
                  autoHighlight
                  onValueChange={(option) => {
                    if (option) {
                      onSelect({
                        accountId: option.accountId,
                        propertyId: option.propertyId,
                      });
                    }
                  }}
                >
                  <ComboboxInput
                    className="w-full"
                    placeholder={t("Select a property…", "选择属性…")}
                    aria-label={t("Search properties", "搜索属性")}
                    disabled={saving}
                  />
                  <ComboboxContent>
                    <ComboboxEmpty>
                      {options.length > 0
                        ? t("No matching properties.", "没有符合条件的属性。")
                        : t(
                            "No properties available. Check the Google accounts below.",
                            "没有可用属性。请检查下方的 Google 账号。",
                          )}
                    </ComboboxEmpty>
                    <ComboboxList>
                      {(group: PropertyGroup) => (
                        <ComboboxGroup
                          key={group.accountId}
                          items={group.items}
                        >
                          <ComboboxLabel className="break-all">
                            {group.label}
                          </ComboboxLabel>
                          <ComboboxCollection>
                            {(option: PropertyOption) => (
                              <ComboboxItem
                                key={`${option.accountId} ${option.id}`}
                                value={option}
                                disabled={!option.selectable}
                              >
                                <span className="min-w-0">
                                  <span className="block break-words">
                                    {option.name}
                                  </span>
                                  {option.detail ? (
                                    <span className="block text-xs text-muted-foreground">
                                      {option.detail}
                                    </span>
                                  ) : null}
                                  {!option.selectable ? (
                                    <span className="block text-xs">
                                      {provider === "gsc"
                                        ? t(
                                            "Ask the property owner for Full access, or verify ownership in Search Console.",
                                            "请属性所有者授予完整访问权限，或在 Search Console 中验证所有权。",
                                          )
                                        : t(
                                            "No verified access",
                                            "未验证访问权限",
                                          )}
                                    </span>
                                  ) : null}
                                </span>
                              </ComboboxItem>
                            )}
                          </ComboboxCollection>
                        </ComboboxGroup>
                      )}
                    </ComboboxList>
                  </ComboboxContent>
                </Combobox>
              )}
            </div>
          )}
          {loading && accounts.length === 0 ? null : (
            <GoogleAccounts
              inline={readOnly}
              accounts={accounts}
              provider={provider}
              loading={loading}
              linking={linking}
              saving={saving}
              manageAccountsUrl={manageAccountsUrl}
              onReconnect={onReconnect}
              onRetry={onRetry}
              onRemove={setRemoving}
            />
          )}
          {provider === "gsc" &&
          !loading &&
          !emptyGsc &&
          accounts.some(
            (account) => accountStatus(account, provider) !== null,
          ) ? (
            <p className="text-xs text-muted-foreground">
              {t("Having trouble?", "遇到问题？")}{" "}
              <a
                href={GSC_SETUP_GUIDE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="o-ws-link"
              >
                {t("Setup guide ↗", "配置指南 ↗")}
              </a>
            </p>
          ) : null}
        </div>
      ) : null}
      {renderActions ? (
        <>
          {setupActions ? <ActionRow>{setupActions}</ActionRow> : null}
          {renderActions(showSave ? { disabled: !canSave || saving } : null)}
        </>
      ) : (
        <ActionRow>
          {setupActions}
          {showSave ? (
            <Btn
              variant="primary"
              size="sm"
              onClick={onSave}
              disabled={!canSave || saving}
            >
              {saving ? t("Saving…", "正在保存…") : saveLabel}
            </Btn>
          ) : null}
          {actions}
        </ActionRow>
      )}
    </div>
  );
}

/** A leading quiet button lines its text up with the fields above. */
function ActionRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1 [&>.o-btn-quiet:first-child]:-ml-2.5">
      {children}
    </div>
  );
}
