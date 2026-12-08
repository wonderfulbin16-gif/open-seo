import { useId } from "react";
import { useLocale } from "@/client/lib/locale";
import { CountryCombobox } from "@/client/components/CountryCombobox";
import { Field, FieldLabel } from "@/client/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/client/components/ui/select";
import {
  getLanguageCode,
  getLanguageOptions,
} from "@/client/features/keywords/locations";
import type { ProjectMarket } from "@/client/features/projects/types";
import {
  isLanguageServedForLocation,
  type LOCATION_OPTIONS,
} from "@/shared/keyword-locations";

const CHINESE_LANGUAGE_NAMES = new Intl.DisplayNames("zh-CN", {
  type: "language",
});

function chineseLanguageName(code: string, fallback: string) {
  if (code === "zh-CN") return "简体中文";
  if (code === "zh-TW") return "繁体中文";
  return CHINESE_LANGUAGE_NAMES.of(code) ?? fallback;
}

/**
 * A market: country plus the language served for it. Shared by project
 * settings, onboarding, and AI visibility setup so the pair — and the rule
 * that changing the country snaps the language to that country's native one —
 * stays identical everywhere.
 */
export function ProjectMarketFields({
  value,
  onChange,
  hideLanguageOnMobile = false,
  countryOptions,
}: {
  value: ProjectMarket;
  onChange: (market: ProjectMarket) => void;
  hideLanguageOnMobile?: boolean;
  /** Defaults to the full country list. */
  countryOptions?: typeof LOCATION_OPTIONS;
}) {
  const { t } = useLocale();
  const countryId = useId();
  const languageId = useId();
  const languageItems = getLanguageOptions(value.locationCode).map(
    (option) => ({
      value: option.code,
      label: t(option.label, chineseLanguageName(option.code, option.label)),
    }),
  );
  // Most countries have exactly one language DataForSEO serves, so the
  // select is only a real choice where there's more than one.
  const languageDisabled = languageItems.length <= 1;
  const usesGoogleAds = !isLanguageServedForLocation(
    value.locationCode,
    value.languageCode,
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor={countryId}>
          {t("Country", "国家或地区")}
        </FieldLabel>
        <CountryCombobox
          id={countryId}
          value={value.locationCode}
          options={countryOptions}
          onChange={(locationCode) =>
            onChange({
              locationCode,
              languageCode: getLanguageCode(locationCode),
            })
          }
        />
      </Field>
      <Field
        className={hideLanguageOnMobile ? "hidden sm:flex" : undefined}
        data-disabled={languageDisabled}
      >
        <FieldLabel htmlFor={languageId}>
          {t("Language", "数据语言")}
        </FieldLabel>
        <Select
          items={languageItems}
          value={value.languageCode}
          onValueChange={(languageCode) => {
            if (languageCode) onChange({ ...value, languageCode });
          }}
          disabled={languageDisabled}
        >
          <SelectTrigger id={languageId} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {languageItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {usesGoogleAds ? (
          <p className="text-sm text-muted-foreground">
            {t(
              "Keyword data uses Google Ads. Domain Overview defaults to US English for this market.",
              "关键词数据来自 Google Ads。此市场的域名概览默认使用美国英语数据。",
            )}
          </p>
        ) : null}
      </Field>
    </div>
  );
}
