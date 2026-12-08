import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MonitorIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { btnClass, Seg } from "@/client/components/optic";
import { LanguageSwitcher } from "@/client/components/LanguageSwitcher";
import { ApiKeySettings } from "@/client/features/settings/ApiKeySettings";
import { DistanceUnitSetting } from "@/client/features/settings/DistanceUnitSetting";
import { everyAppAccountQueryOptions } from "@/client/features/every-app/everyAppAccountQueries";
import { ImportFromSelfHosted } from "@/client/features/every-app/ImportFromSelfHosted";
import { MoveToEveryAppSettings } from "@/client/features/every-app/MoveToEveryAppSettings";
import { DeleteAccountSettings } from "@/client/features/settings/DeleteAccountSettings";
import { McpConnectionsSettings } from "@/client/features/settings/McpConnectionsSettings";
import { PrivacySettings } from "@/client/features/settings/PrivacySettings";
import { Row, Section } from "@/client/features/settings/optic/layout";
import { useLocale } from "@/client/lib/locale";
import { type ThemePreference, useThemePreference } from "@/client/lib/theme";
import {
  isEveryAppClientAuthMode,
  isHostedClientAuthMode,
  usesBetterAuthClient,
} from "@/lib/auth-mode";
import { version } from "../../../../package.json";

export const Route = createFileRoute("/_app/settings/")({
  component: PersonalSettings,
});

function PersonalSettings() {
  const { t } = useLocale();
  const isHosted = isHostedClientAuthMode();
  // API keys need Better Auth accounts (hosted or the standalone Docker
  // edition); the analytics choices only exist on hosted.
  const hasAccounts = usesBetterAuthClient();
  return (
    <>
      <Section title={t("Appearance", "外观")}>
        <Row label={t("Language", "语言")}>
          <LanguageSwitcher />
        </Row>
        <Row label={t("Theme", "主题")}>
          <ThemeSeg />
        </Row>
        <DistanceUnitSetting />
      </Section>

      {isEveryAppClientAuthMode() ? <EveryAppSettings /> : null}

      {isHosted ? <McpConnectionsSettings /> : null}

      {hasAccounts ? <ApiKeySettings /> : null}

      {isHosted || isEveryAppClientAuthMode() ? null : (
        <MoveToEveryAppSettings />
      )}

      {isHosted ? (
        <PrivacySettings />
      ) : (
        <Section title={t("About", "关于")}>
          <Row label={t("Version", "版本")}>
            <span className="o-ws-faint o-tnum">v{version}</span>
          </Row>
        </Section>
      )}

      {isHosted ? <DeleteAccountSettings /> : null}
    </>
  );
}

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  zhLabel: string;
  Icon: typeof SunIcon;
}[] = [
  { value: "system", label: "System", zhLabel: "跟随系统", Icon: MonitorIcon },
  { value: "light", label: "Light", zhLabel: "浅色", Icon: SunIcon },
  { value: "dark", label: "Dark", zhLabel: "深色", Icon: MoonIcon },
];

function ThemeSeg() {
  const { t } = useLocale();
  const { themePreference, setThemePreference } = useThemePreference();
  return (
    <Seg
      label={t("Theme", "主题")}
      value={themePreference}
      onChange={setThemePreference}
      options={THEME_OPTIONS.map(({ value, label, zhLabel, Icon }) => ({
        value,
        label: (
          <span className="o-ws-seg-opt">
            <Icon aria-hidden />
            {t(label, zhLabel)}
          </span>
        ),
      }))}
    />
  );
}

// Behind an Every App gateway, which owns the account, the team and the AI
// connections: say so, link back, and take a move from a self-hosted install.
function EveryAppSettings() {
  const { t } = useLocale();
  const { data: account } = useQuery(everyAppAccountQueryOptions());
  return (
    <Section title="Every App">
      <Row
        label={t("Account and team", "账号和团队")}
        description={t(
          "Your account, teammates and AI connections are managed on Every App.",
          "请在 Every App 中管理账号、团队成员和 AI 连接。",
        )}
      >
        {account?.gatewayUrl ? (
          <a className={btnClass("secondary", "sm")} href={account.gatewayUrl}>
            {t("Open Every App", "打开 Every App")}
          </a>
        ) : null}
      </Row>
      <ImportFromSelfHosted />
    </Section>
  );
}
