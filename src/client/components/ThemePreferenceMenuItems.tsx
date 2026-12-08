import type { ReactNode } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { Seg } from "@/client/components/optic";
import {
  DropdownMenuLabel,
  DropdownMenuGroup,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/client/components/ui/dropdown-menu";
import { useLocale } from "@/client/lib/locale";
import { type ThemePreference, useThemePreference } from "@/client/lib/theme";

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  labelZh: string;
  icon: ReactNode;
}[] = [
  {
    value: "system",
    label: "System",
    labelZh: "跟随系统",
    icon: <MonitorIcon />,
  },
  { value: "light", label: "Light", labelZh: "浅色", icon: <SunIcon /> },
  { value: "dark", label: "Dark", labelZh: "深色", icon: <MoonIcon /> },
];

/** System / Light / Dark segmented radio for the account menu. */
export function ThemePreferenceRadio() {
  const { t } = useLocale();
  const { themePreference, setThemePreference } = useThemePreference();

  return (
    <Seg
      size="sm"
      label={t("Theme", "主题")}
      value={themePreference}
      onChange={setThemePreference}
      options={THEME_OPTIONS.map(({ value, label, labelZh, icon }) => ({
        value,
        label: (
          <span
            title={t(label, labelZh)}
            className="flex items-center [&_svg]:size-4"
          >
            {icon}
            <span className="sr-only">{t(label, labelZh)}</span>
          </span>
        ),
      }))}
    />
  );
}

export function ThemePreferenceDropdownItems() {
  const { t } = useLocale();
  const { themePreference, setThemePreference } = useThemePreference();

  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>{t("Theme", "主题")}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={themePreference}
        onValueChange={(value) => {
          const option = THEME_OPTIONS.find((item) => item.value === value);
          if (option) setThemePreference(option.value);
        }}
      >
        {THEME_OPTIONS.map(({ value, label, labelZh, icon }) => (
          <DropdownMenuRadioItem key={value} value={value}>
            {icon} {t(label, labelZh)}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuGroup>
  );
}
