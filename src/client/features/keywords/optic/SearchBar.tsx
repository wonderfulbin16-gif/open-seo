import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { InfoIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { useIsMobile } from "@/client/hooks/use-mobile";
import { LocationChipSelect } from "@/client/components/LocationSelect";
import { SerpLocationChip } from "@/client/components/SerpLocationCombobox";
import { usePrewarmSerpLocations } from "@/client/components/usePrewarmSerpLocations";
import { getFieldError } from "@/client/lib/forms";
import { MAX_KEYWORDS_PER_SUBMIT } from "@/client/features/keywords/keywordResearchTypes";
import { isLabsLocationCode } from "@/client/features/keywords/locations";
import { getIsoCountryCode } from "@/shared/keyword-locations";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import { SearchOptions } from "./SearchOptions";

type Props = {
  controller: KeywordResearchControllerState;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
};

/**
 * The search bar: thick glass across the full width of the content, so its
 * edges line up with the panels below. Keyword · market · options · Search.
 */
export function SearchBar({ controller, inputRef }: Props) {
  const { t } = useLocale();
  const { controlsForm, handleSearchSubmit } = controller;
  const isMobile = useIsMobile();

  return (
    <form
      noValidate
      role="search"
      aria-label={t("Keyword research", "关键词研究")}
      onSubmit={handleSearchSubmit}
    >
      <controlsForm.Field name="keyword">
        {(field) => {
          const keywordError = getFieldError(field.state.meta.errors);
          const lines = Math.min(
            MAX_KEYWORDS_PER_SUBMIT,
            Math.max(1, field.state.value.split("\n").length),
          );
          return (
            <>
              <div
                className="o-search o-lens o-thick o-cast"
                data-glass="search"
                data-invalid={keywordError ? "" : undefined}
              >
                <label className="o-q">
                  <MagnifyingGlassIcon aria-hidden />
                  <textarea
                    ref={inputRef}
                    rows={lines}
                    value={field.state.value}
                    placeholder={
                      isMobile
                        ? t(
                            "A keyword, or a pattern like best * tools",
                            "输入关键词，或使用 best * tools 之类的匹配模式",
                          )
                        : t(
                            "Enter a keyword, or a pattern like best * for dogs",
                            "输入关键词，或使用 best * for dogs 之类的匹配模式",
                          )
                    }
                    aria-label={t("Keywords", "关键词")}
                    aria-invalid={keywordError ? true : undefined}
                    aria-describedby={
                      keywordError ? "keyword-error" : undefined
                    }
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onKeyDown={(event) => {
                      // Enter searches. Shift+Enter adds a line: one keyword per
                      // line opens one tab each, up to five.
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        void controlsForm.handleSubmit();
                      }
                    }}
                  />
                </label>
                <div className="o-search-tools">
                  <span className="o-vsep" aria-hidden />
                  <MarketFields controller={controller} />
                  <span className="o-vsep" aria-hidden />
                  <SearchOptions controller={controller} />
                  <button type="submit" className="o-btn o-btn-primary">
                    {t("Search", "搜索")}
                  </button>
                </div>
              </div>
              {keywordError ? (
                <p
                  id="keyword-error"
                  role="alert"
                  className="o-search-note o-bad"
                >
                  <InfoIcon aria-hidden />
                  {keywordError}
                </p>
              ) : null}
            </>
          );
        }}
      </controlsForm.Field>
      <controlsForm.Subscribe selector={(state) => state.values.locationCode}>
        {(locationCode) =>
          controller.usesLabsData(locationCode) ? null : (
            <p className="o-search-note" role="status">
              <InfoIcon aria-hidden />
              {isLabsLocationCode(locationCode)
                ? t(
                    "Keyword data for this language comes from Google Ads. Search volume, CPC and trends are available.",
                    "此数据语言的关键词数据来自 Google Ads，可查看搜索量、每次点击费用及趋势。",
                  )
                : t(
                    "Keyword data for this country comes from Google Ads. Volume, CPC and trends are available. Difficulty and intent are not.",
                    "此国家或地区的关键词数据来自 Google Ads，可查看搜索量、每次点击费用及趋势。",
                  )}
            </p>
          )
        }
      </controlsForm.Subscribe>
    </form>
  );
}

function MarketFields({
  controller,
}: {
  controller: KeywordResearchControllerState;
}) {
  const { controlsForm } = controller;
  return (
    <div className="o-market">
      <controlsForm.Field name="locationCode">
        {(field) => (
          <LocationChipSelect
            value={field.state.value}
            onChange={(code) => {
              field.handleChange(code);
              // An area belongs to one country.
              controlsForm.setFieldValue("locationName", undefined);
            }}
            trigger={
              <button type="button" className="o-btn o-btn-quiet o-country" />
            }
          />
        )}
      </controlsForm.Field>
      <controlsForm.Subscribe selector={(state) => state.values.locationCode}>
        {(locationCode) => (
          <controlsForm.Field name="locationName">
            {(field) => (
              <CityField
                locationCode={locationCode}
                value={field.state.value}
                onChange={(name) => field.handleChange(name)}
              />
            )}
          </controlsForm.Field>
        )}
      </controlsForm.Subscribe>
    </div>
  );
}

/**
 * Optional city, county or region inside the country. Empty means national
 * volume. The location list warms on first focus, so page views that never
 * use it cost nothing.
 */
function CityField({
  locationCode,
  value,
  onChange,
}: {
  locationCode: number;
  value: string | undefined;
  onChange: (name: string | undefined) => void;
}) {
  const { t } = useLocale();
  const [focused, setFocused] = useState(false);
  const countryCode = getIsoCountryCode(locationCode);
  usePrewarmSerpLocations(countryCode, focused);
  return (
    <div
      className="flex min-w-0 items-center"
      onFocus={() => setFocused(true)}
      title={t(
        "Search volume for one city, county or region. Leave empty for the whole country.",
        "查看单个城市、县或地区的搜索量。留空则查询整个国家或地区。",
      )}
    >
      <SerpLocationChip
        value={value}
        onChange={onChange}
        countryCode={countryCode}
        label={t("City", "城市")}
        trigger={
          <button
            type="button"
            className={cn(
              "o-btn o-btn-quiet min-w-0",
              value ? "o-city-set" : "o-city-empty",
            )}
          />
        }
        renderClear={({ onClick, label }) => (
          <button
            type="button"
            className="o-clear"
            aria-label={label}
            onClick={onClick}
          >
            <XIcon aria-hidden />
          </button>
        )}
      />
    </div>
  );
}
