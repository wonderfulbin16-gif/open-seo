import { useLocale } from "@/client/lib/locale";
import { useId, useState, type FormEvent, type RefObject } from "react";
import {
  CaretDownIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  UsersIcon,
  XIcon,
} from "@phosphor-icons/react";
import { cn } from "cn";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import { useIsMobile } from "@/client/hooks/use-mobile";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import { applyBillingMarkupUsd } from "@/shared/billing";
import { type ResearchScope } from "@/shared/researchScope";
import { BrandScopeMenu } from "./BrandScopeMenu";
import { BRAND_LOOKUP_MAX_INPUT_LENGTH } from "@/types/schemas/ai-search";

/** The most competitors one Share of Voice comparison takes. */
export const MAX_COMPETITORS = 5;

/**
 * One brand lookup = 6 DataForSEO calls (aggregated_metrics + top_pages +
 * mentions_search × 2 platforms). Rounded up with headroom because
 * mentions_search is row-priced at the full 100-row sample per platform.
 */
const BRAND_LOOKUP_RAW_COST_USD = 0.85;

/**
 * Adding competitors triggers 2 extra cross_aggregated_metrics calls (one per
 * platform). Measured live (Jun 2026) at $0.101 each — $0.202 total for a
 * 4-group comparison — via `pnpm billing:brand-lookup --competitors=...`. A
 * fixed estimate, marked up once at module load exactly like the base.
 */
const BRAND_LOOKUP_COMPETITOR_RAW_COST_USD = 0.2;

// Hosted customers are billed the marked-up USD; self-hosted users pay
// DataForSEO directly at the raw rate.
const markup = (rawUsd: number) =>
  isHostedClientAuthMode() ? applyBillingMarkupUsd(rawUsd) : rawUsd;

export const LOOKUP_COST_USD = markup(BRAND_LOOKUP_RAW_COST_USD);
export const COMPETITOR_COST_USD = markup(BRAND_LOOKUP_COMPETITOR_RAW_COST_USD);

export type BrandLookupError = {
  field: "query" | "competitors";
  message: string;
};

/**
 * The search bar, thick glass across the content like Keyword Research's:
 * brand or domain · scope · competitors · cost · Search.
 */
export function BrandSearchBar({
  query,
  onQueryChange,
  scope,
  onScopeChange,
  scopeDisabledReason,
  competitors,
  onCompetitorsChange,
  competitorsOpen,
  onCompetitorsOpenChange,
  competitorSuggestions,
  onSubmit,
  validationError,
  inputRef,
}: {
  query: string;
  onQueryChange: (next: string) => void;
  scope: ResearchScope;
  onScopeChange: (next: ResearchScope) => void;
  scopeDisabledReason: string | undefined;
  competitors: string[];
  onCompetitorsChange: (next: string[]) => void;
  competitorsOpen: boolean;
  onCompetitorsOpenChange: (open: boolean) => void;
  competitorSuggestions: string[];
  onSubmit: (event: FormEvent) => void;
  validationError: BrandLookupError | null;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  const { t } = useLocale();
  const isMobile = useIsMobile();
  const queryError = validationError?.field === "query";
  const cost =
    LOOKUP_COST_USD + (competitors.length > 0 ? COMPETITOR_COST_USD : 0);

  return (
    <form
      noValidate
      role="search"
      aria-label={t("Brand lookup", "品牌查询")}
      onSubmit={onSubmit}
    >
      <div
        className="o-search o-lens o-thick o-cast"
        data-glass="search"
        data-invalid={validationError ? "" : undefined}
      >
        <label className="o-q bl-q-field">
          <MagnifyingGlassIcon aria-hidden />
          <input
            ref={inputRef}
            value={query}
            maxLength={BRAND_LOOKUP_MAX_INPUT_LENGTH}
            placeholder={
              isMobile
                ? t("A brand or domain", "品牌或域名")
                : t(
                    "Enter a brand name or domain, like ahrefs.com",
                    "输入品牌名称或域名，例如 ahrefs.com",
                  )
            }
            aria-label={t("Brand name or domain", "品牌名称或域名")}
            aria-invalid={queryError || undefined}
            aria-describedby={
              validationError ? "brand-lookup-error" : undefined
            }
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </label>
        <div className="o-search-tools">
          <span className="o-vsep" aria-hidden />
          <BrandScopeMenu
            value={scope}
            onChange={onScopeChange}
            disabledReason={scopeDisabledReason}
          />
          <CompetitorsField
            value={competitors}
            onChange={onCompetitorsChange}
            open={competitorsOpen}
            onOpenChange={onCompetitorsOpenChange}
            suggestions={competitorSuggestions}
            invalid={validationError?.field === "competitors"}
          />
          <span className="o-vsep" aria-hidden />
          <span
            className="bl-cost o-tnum"
            title={
              competitors.length > 0
                ? t(
                    `Estimated cost: $${LOOKUP_COST_USD.toFixed(2)} for the lookup, plus about $${COMPETITOR_COST_USD.toFixed(2)} to compare competitors.`,
                    `预计费用：查询 $${LOOKUP_COST_USD.toFixed(2)}，比较竞争对手约另需 $${COMPETITOR_COST_USD.toFixed(2)}。`,
                  )
                : t(
                    `Estimated cost of one lookup. Comparing competitors adds about $${COMPETITOR_COST_USD.toFixed(2)}.`,
                    `单次查询的预计费用。比较竞争对手预计另需 $${COMPETITOR_COST_USD.toFixed(2)}。`,
                  )
            }
          >
            {t(`Est. $${cost.toFixed(2)}`, `预计 $${cost.toFixed(2)}`)}
          </span>
          <button type="submit" className="o-btn o-btn-primary">
            {t("Search", "搜索")}
          </button>
        </div>
      </div>
      {validationError ? (
        <p id="brand-lookup-error" role="alert" className="o-search-note o-bad">
          <InfoIcon aria-hidden />
          {validationError.message}
        </p>
      ) : (
        // Phones have no room for the estimate in the bar.
        <p className="o-search-note bl-cost-note o-tnum">
          {t(
            `Estimated cost $${cost.toFixed(2)}`,
            `预计费用 $${cost.toFixed(2)}`,
          )}
        </p>
      )}
    </form>
  );
}

/** Split typed text into competitors, keeping order and dropping repeats. */
function addCompetitors(current: string[], text: string) {
  const next = [...current];
  for (const part of text.split(",")) {
    const name = part.trim();
    if (!name) continue;
    if (next.some((item) => item.toLowerCase() === name.toLowerCase()))
      continue;
    if (next.length >= MAX_COMPETITORS) break;
    next.push(name);
  }
  return next;
}

/**
 * Up to five competitors for Share of Voice. Empty reads t("Competitors", "竞争对手"); once
 * some are set, the first shows with a count and a clear button takes the
 * chevron's place.
 */
function CompetitorsField({
  value,
  onChange,
  open,
  onOpenChange,
  suggestions,
  invalid,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestions: string[];
  invalid: boolean;
}) {
  const { t } = useLocale();
  const id = useId();
  const [text, setText] = useState("");
  const set = value.length > 0;
  const full = value.length >= MAX_COMPETITORS;
  const picks = suggestions.filter(
    (name) => !value.some((item) => item.toLowerCase() === name.toLowerCase()),
  );
  const commit = () => {
    if (!text.trim()) return;
    onChange(addCompetitors(value, text));
    setText("");
  };

  return (
    <div className="o-market">
      <Popover
        open={open}
        onOpenChange={(next) => {
          // Text typed but not yet added still counts when the popover closes.
          if (!next) commit();
          onOpenChange(next);
        }}
      >
        <PopoverTrigger
          render={
            <button
              type="button"
              className={cn(
                "o-btn o-btn-quiet pe-chip min-w-0",
                set ? "pe-chip-set" : "pe-chip-empty",
                invalid && "bl-chip-bad",
              )}
              aria-label={
                set
                  ? t(
                      `Competitors: ${value.join(", ")}`,
                      `竞争对手：${value.join("、")}`,
                    )
                  : t("Add competitors to compare", "添加竞争对手进行比较")
              }
              title={set ? value.join(", ") : undefined}
            />
          }
        >
          <UsersIcon aria-hidden />
          <span className="pe-chip-text">
            {set ? value[0] : t("Competitors", "竞争对手")}
          </span>
          {value.length > 1 ? (
            <span className="bl-chip-more o-tnum">+{value.length - 1}</span>
          ) : null}
          {set ? null : <CaretDownIcon aria-hidden />}
        </PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={10}
          className="o-pop pe-pop bl-comp-pop gap-0"
        >
          <div className="o-pop-h">
            <b>{t("Compare with competitors", "比较竞争对手")}</b>
            <span className="o-tnum">
              {t(
                `${value.length} of ${MAX_COMPETITORS}`,
                `已添加 ${value.length} / ${MAX_COMPETITORS} 个`,
              )}
            </span>
          </div>
          {set ? (
            <ul className="bl-comp-list">
              {value.map((name) => (
                <li key={name} className="o-chip">
                  <span className="bl-comp-name" title={name}>
                    {name}
                  </span>
                  <button
                    type="button"
                    className="o-x"
                    aria-label={t(`Remove ${name}`, `移除 ${name}`)}
                    onClick={() =>
                      onChange(value.filter((item) => item !== name))
                    }
                  >
                    <XIcon aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="o-pop-field">
            <label
              className="o-field"
              htmlFor={id}
              data-disabled={full ? "" : undefined}
            >
              <UsersIcon aria-hidden />
              <input
                id={id}
                value={text}
                disabled={full}
                placeholder={
                  full
                    ? t(
                        "That's the most one lookup compares",
                        "已达到单次查询的竞争对手上限",
                      )
                    : t(
                        "A brand or domain, then Enter",
                        "输入品牌或域名后按回车",
                      )
                }
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  const next = event.target.value;
                  // A comma adds what came before it.
                  if (next.includes(",")) {
                    onChange(addCompetitors(value, next));
                    setText("");
                  } else setText(next);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (text.trim()) commit();
                    else onOpenChange(false);
                  } else if (
                    event.key === "Backspace" &&
                    text === "" &&
                    value.length > 0
                  ) {
                    onChange(value.slice(0, -1));
                  }
                }}
              />
            </label>
            <p className="pe-pop-hint">
              {t(
                `Adds about $${COMPETITOR_COST_USD.toFixed(2)} to the lookup.`,
                `查询预计另需 $${COMPETITOR_COST_USD.toFixed(2)}。`,
              )}
            </p>
          </div>
          {picks.length > 0 && !full ? (
            <div className="o-pop-field">
              <span className="o-pop-label">
                {t("Competitors you track", "你跟踪的竞争对手")}
              </span>
              <div className="pe-picks">
                {picks.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className="o-preset"
                    onClick={() => onChange(addCompetitors(value, name))}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {set ? (
        <button
          type="button"
          className="o-clear"
          aria-label={t("Clear competitors", "清空竞争对手")}
          onClick={() => onChange([])}
        >
          <XIcon aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
