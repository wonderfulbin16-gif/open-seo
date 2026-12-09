import { useLocale } from "@/client/lib/locale";
import { countryOptionLabel } from "@/client/components/CountryCombobox";
import { useMemo, type ReactElement } from "react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { CountryFlag } from "@/client/components/CountryFlag";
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
  ComboboxTrigger,
} from "@/client/components/ui/combobox";
import { InputGroupAddon } from "@/client/components/ui/input-group";
import { LOCATION_OPTIONS } from "@/shared/keyword-locations";

type LocationOption = (typeof LOCATION_OPTIONS)[number];
type LocationGroup = { value: string; items: LocationOption[] };

type Props = {
  value: number;
  onChange: (locationCode: number) => void;
};

// The ten countries with the most projects.
const POPULAR_LOCATION_CODES = new Set([
  2036, 2076, 2124, 2250, 2276, 2356, 2528, 2724, 2826, 2840,
]);

function matches(option: LocationOption, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return (
    option.label.toLowerCase().includes(needle) ||
    option.shortLabel.toLowerCase().includes(needle)
  );
}

function groupLocationOptions(selected: LocationOption | null) {
  const rest = LOCATION_OPTIONS.filter((option) => option !== selected);
  const groups: LocationGroup[] = [
    // The selected country needs no heading: it sits first with its check.
    { value: "", items: selected ? [selected] : [] },
    {
      value: "Popular",
      items: rest.filter((option) => POPULAR_LOCATION_CODES.has(option.code)),
    },
    {
      value: "All countries",
      items: rest.filter((option) => !POPULAR_LOCATION_CODES.has(option.code)),
    },
  ];
  return groups.filter((group) => group.items.length > 0);
}

/** A compact country picker button, with its search inside the list. */
export function LocationChipSelect({
  value,
  onChange,
  trigger,
}: Props & {
  /** The trigger element. */
  trigger: ReactElement;
}) {
  const { locale, t } = useLocale();
  const selected =
    LOCATION_OPTIONS.find((option) => option.code === value) ?? null;
  const groups = useMemo(() => groupLocationOptions(selected), [selected]);
  const labelFor = (option: LocationOption) =>
    countryOptionLabel(option, locale);
  const label = selected
    ? labelFor(selected)
    : t("Select country", "选择国家或地区");

  return (
    <Combobox
      items={groups}
      value={selected}
      itemToStringLabel={labelFor}
      autoHighlight
      filter={(option, query) =>
        matches(option, query) ||
        (locale === "zh-CN" && labelFor(option).includes(query.trim()))
      }
      onValueChange={(option: LocationOption | null) => {
        if (option) onChange(option.code);
      }}
    >
      <ComboboxTrigger
        aria-label={t(`Country: ${label}`, `国家或地区：${label}`)}
        render={trigger}
      >
        <CountryFlag locationCode={value} />
        {label}
      </ComboboxTrigger>
      <ComboboxContent className="w-64">
        <ComboboxInput
          showTrigger={false}
          placeholder={t("Search", "搜索")}
          aria-label={t("Search countries", "搜索国家或地区")}
        >
          <InputGroupAddon>
            <MagnifyingGlassIcon />
          </InputGroupAddon>
        </ComboboxInput>
        <ComboboxEmpty>
          {t("No countries match.", "没有匹配的国家或地区。")}
        </ComboboxEmpty>
        <ComboboxList>
          {(group: LocationGroup) => (
            <ComboboxGroup key={group.value} items={group.items}>
              {group.value ? (
                <ComboboxLabel>
                  {group.value === "Popular"
                    ? t("Popular", "常用国家或地区")
                    : t("All countries", "所有国家或地区")}
                </ComboboxLabel>
              ) : null}
              <ComboboxCollection>
                {(option: LocationOption) => (
                  <ComboboxItem key={option.code} value={option}>
                    <CountryFlag locationCode={option.code} />
                    {labelFor(option)}
                  </ComboboxItem>
                )}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
