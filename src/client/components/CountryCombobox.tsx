import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/client/components/ui/combobox";
import { LOCATION_OPTIONS } from "@/shared/keyword-locations";
import { useLocale } from "@/client/lib/locale";

const CHINESE_COUNTRY_NAMES = new Intl.DisplayNames("zh-CN", {
  type: "region",
});

type LocationOption = (typeof LOCATION_OPTIONS)[number];

export function countryOptionLabel(
  option: LocationOption,
  locale: "en" | "zh-CN",
) {
  if (locale === "en") return option.label;
  const code = option.shortLabel === "UK" ? "GB" : option.shortLabel;
  return CHINESE_COUNTRY_NAMES.of(code) ?? option.label;
}

// Matches the start of the name or of any word in it, so "uni" finds United
// States, not Tunisia, and "united states" still finds United States.
function matchesCountry(option: LocationOption, query: string) {
  const needle = query.trim().toLowerCase();
  const label = option.label.toLowerCase();
  return (
    label.startsWith(needle) ||
    label.split(/[\s-]+/).some((word) => word.startsWith(needle)) ||
    option.shortLabel.toLowerCase().startsWith(needle)
  );
}

/** A searchable country picker. `value` is a DataForSEO location code. */
export function CountryCombobox({
  id,
  value,
  onChange,
  options = LOCATION_OPTIONS,
}: {
  id?: string;
  value: number;
  onChange: (locationCode: number) => void;
  /** Defaults to the full country list. */
  options?: readonly LocationOption[];
}) {
  const { locale, t } = useLocale();
  const country = options.find((option) => option.code === value) ?? null;
  const labelFor = (option: LocationOption) =>
    countryOptionLabel(option, locale);

  return (
    <Combobox
      items={options}
      value={country}
      itemToStringLabel={labelFor}
      autoHighlight
      filter={(option, query) =>
        matchesCountry(option, query) ||
        (locale === "zh-CN" && labelFor(option).includes(query.trim()))
      }
      onValueChange={(option) => {
        if (option) onChange(option.code);
      }}
    >
      <ComboboxInput
        id={id}
        className="w-full"
        placeholder={t("Search countries", "搜索国家或地区")}
      />
      <ComboboxContent>
        <ComboboxEmpty>
          {t("No countries match.", "没有匹配的国家或地区。")}
        </ComboboxEmpty>
        <ComboboxList>
          {(option: LocationOption) => (
            <ComboboxItem key={option.code} value={option}>
              {labelFor(option)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
