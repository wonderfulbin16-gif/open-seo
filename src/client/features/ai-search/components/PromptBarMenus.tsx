import { useLocale } from "@/client/lib/locale";
import { useId } from "react";
import { sortBy } from "remeda";
import {
  CheckIcon,
  CaretDownIcon,
  SlidersHorizontalIcon,
} from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/client/components/ui/combobox";
import type { PromptExplorerSearch } from "@/client/features/ai-search/promptExplorerQuery";
import {
  WEB_SEARCH_COUNTRY_CODES,
  ignoresWebSearchCountry,
  supportsWebSearchCountry,
} from "@/shared/prompt-search-countries";
import {
  formatCountryLabel,
  formatModelLabel,
} from "@/shared/prompt-explorer-labels";
import {
  PROMPT_EXPLORER_MODELS,
  type PromptExplorerModel,
  type WebSearchCountrySelection,
} from "@/types/schemas/ai-search";
import { ModelIcon, ToggleRow } from "./marks";

/** The search bar's menus: models, brand, and web search options. */

type Form = PromptExplorerSearch;
type Update = <K extends keyof Form>(key: K, value: Form[K]) => void;

const COUNTRY_ITEMS: Array<{
  value: WebSearchCountrySelection;
  label: string;
}> = [
  { value: "default", label: "No country" },
  ...sortBy(
    WEB_SEARCH_COUNTRY_CODES.map((code) => ({
      value: code,
      label: formatCountryLabel(code),
    })),
    (item) => item.label,
  ),
];

type Translate = ReturnType<typeof useLocale>["t"];

const chineseCountries = new Intl.DisplayNames("zh-CN", { type: "region" });

function countryLabel(code: WebSearchCountrySelection, t: Translate) {
  if (code === "default") return t("No country", "不限国家或地区");
  const english = formatCountryLabel(code);
  return t(english, chineseCountries.of(code) ?? english);
}

function countryNote(
  model: PromptExplorerModel,
  form: Form,
  blocked: PromptExplorerModel[],
  t: Translate,
) {
  if (!form.webSearch || form.webSearchCountryCode === "default") return null;
  if (blocked.includes(model))
    return t(
      `Can't search from ${formatCountryLabel(form.webSearchCountryCode)}`,
      `无法从${countryLabel(form.webSearchCountryCode, t)}搜索`,
    );
  if (ignoresWebSearchCountry(model))
    return t("Answers without the country", "回答时不使用所选国家或地区");
  return null;
}

export function ModelsMenu({
  form,
  update,
  blocked,
  runnable,
}: {
  form: Form;
  update: Update;
  blocked: PromptExplorerModel[];
  runnable: PromptExplorerModel[];
}) {
  const { t } = useLocale();
  const label =
    runnable.length === 0
      ? t("No model", "无模型")
      : runnable.length === 1
        ? formatModelLabel(runnable[0])
        : runnable.length === PROMPT_EXPLORER_MODELS.length
          ? t("All models", "所有模型")
          : t(`${runnable.length} models`, `${runnable.length} 个模型`);
  const toggle = (model: PromptExplorerModel) =>
    update(
      "models",
      form.models.includes(model)
        ? form.models.filter((m) => m !== model)
        : [...form.models, model],
    );

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet pe-chip"
            aria-label={t(
              `Models: ${runnable.map(formatModelLabel).join(", ") || "none"}`,
              `模型：${runnable.map(formatModelLabel).join("、") || "无"}`,
            )}
          />
        }
      >
        <span className="pe-model-ics" aria-hidden>
          {runnable.map((model) => (
            <ModelIcon key={model} k={model} />
          ))}
        </span>
        <span>{label}</span>
        <CaretDownIcon aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop pe-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("Models", "模型")}</b>
        </div>
        <div
          className="o-radio-list"
          role="group"
          aria-label={t("Models", "模型")}
        >
          {PROMPT_EXPLORER_MODELS.map((model) => {
            const unavailable = blocked.includes(model);
            const on = form.models.includes(model) && !unavailable;
            // At least one model stays chosen.
            const last = on && runnable.length === 1;
            const note = countryNote(model, form, blocked, t);
            return (
              <button
                key={model}
                type="button"
                role="checkbox"
                className="o-radio pe-model-opt"
                aria-checked={on}
                aria-disabled={last || undefined}
                disabled={unavailable}
                title={
                  last
                    ? t("Keep at least one model", "请保留至少一个模型")
                    : undefined
                }
                onClick={() => {
                  if (!last) toggle(model);
                }}
              >
                <span className="pe-model-opt-main">
                  <ModelIcon k={model} />
                  <span>
                    <b>{formatModelLabel(model)}</b>
                    {note ? <small>{note}</small> : null}
                  </span>
                </span>
                <CheckIcon aria-hidden />
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Web search and its country. They apply to the next ask. */
export function AskOptions({
  form,
  update,
  defaultCountry,
}: {
  form: Form;
  update: Update;
  defaultCountry: WebSearchCountrySelection;
}) {
  const { t } = useLocale();
  const webId = useId();
  const countryId = useId();
  const changed = [
    !form.webSearch,
    form.webSearch && form.webSearchCountryCode !== defaultCountry,
  ].filter(Boolean).length;
  // Countries no chosen model can use are left out, except the current one.
  const items = COUNTRY_ITEMS.filter(
    (item) =>
      item.value === "default" ||
      item.value === form.webSearchCountryCode ||
      form.models.some((model) => supportsWebSearchCountry(model, item.value)),
  );

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet"
            aria-label={
              changed > 0
                ? t(`Options, ${changed} changed`, `选项，已更改 ${changed} 项`)
                : t("Options", "选项")
            }
          />
        }
      >
        <SlidersHorizontalIcon aria-hidden />
        <span className="o-lbl">{t("Options", "选项")}</span>
        {changed > 0 ? <span className="o-badge">{changed}</span> : null}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop pe-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("Options", "选项")}</b>
          <span>{t("Apply to your next ask", "应用于下一次提问")}</span>
        </div>
        <ToggleRow
          id={webId}
          label={t("Let models search the web", "允许模型搜索网页")}
          help={t(
            "Answers can then cite their sources.",
            "回答可以引用网页来源。",
          )}
          checked={form.webSearch}
          onChange={(checked) => update("webSearch", checked)}
        />
        <div className="o-pop-sep" />
        <div
          className="o-pop-field"
          data-disabled={form.webSearch ? undefined : ""}
        >
          <label className="o-pop-label" htmlFor={countryId}>
            {t("Search from a country", "从指定国家或地区搜索")}
          </label>
          <Combobox
            items={items}
            value={
              COUNTRY_ITEMS.find(
                (item) => item.value === form.webSearchCountryCode,
              ) ?? null
            }
            itemToStringLabel={(item) => countryLabel(item.value, t)}
            autoHighlight
            onValueChange={(item) => {
              if (item) update("webSearchCountryCode", item.value);
            }}
            disabled={!form.webSearch}
          >
            <ComboboxInput
              id={countryId}
              placeholder={t("Search countries", "搜索国家或地区")}
              className="w-full"
            />
            <ComboboxContent>
              <ComboboxEmpty>
                {t(
                  "No supported country matches.",
                  "没有匹配的受支持国家或地区。",
                )}
              </ComboboxEmpty>
              <ComboboxList>
                {(item: (typeof COUNTRY_ITEMS)[number]) => (
                  <ComboboxItem key={item.value} value={item}>
                    {countryLabel(item.value, t)}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          {form.webSearch ? null : (
            <p className="pe-pop-hint">
              {t(
                "Turn on web search to choose a country.",
                "请先开启网页搜索，再选择国家或地区。",
              )}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
