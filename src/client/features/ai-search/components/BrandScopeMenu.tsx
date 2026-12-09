import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import {
  RESEARCH_SCOPES,
  RESEARCH_SCOPE_DESCRIPTIONS,
  RESEARCH_SCOPE_EXAMPLES,
  RESEARCH_SCOPE_LABELS,
  type ResearchScope,
} from "@/shared/researchScope";

type Translate = ReturnType<typeof useLocale>["t"];

const SCOPE_LABELS_ZH = {
  exact_url: "精确网址",
  subfolder: "子目录",
  domain: "域名",
  subdomains: "含子域名",
};

const SCOPE_DESCRIPTIONS_ZH = {
  exact_url: "仅查询这一页",
  subfolder: "查询此路径及其下的页面",
  domain: "查询此主机名下的页面",
  subdomains: "查询此域名及其所有子域名",
};

export function brandScopeLabel(scope: ResearchScope, t: Translate) {
  return t(RESEARCH_SCOPE_LABELS[scope], SCOPE_LABELS_ZH[scope]);
}

/**
 * Scope applies to domains only. For a brand name the chip stays in place,
 * greyed, so the bar doesn't reshuffle as you type.
 */
export function BrandScopeMenu({
  value,
  onChange,
  disabledReason,
}: {
  value: ResearchScope;
  onChange: (scope: ResearchScope) => void;
  disabledReason: string | undefined;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        disabled={disabledReason != null}
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet pe-chip bl-scope"
            aria-label={t(
              `Scope: ${RESEARCH_SCOPE_LABELS[value]}`,
              `范围：${brandScopeLabel(value, t)}`,
            )}
            title={disabledReason}
          />
        }
      >
        <span>{brandScopeLabel(value, t)}</span>
        <CaretDownIcon aria-hidden />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        className="o-pop pe-pop gap-0"
      >
        <div className="o-pop-h">
          <b>{t("Scope", "范围")}</b>
        </div>
        <div
          className="o-radio-list"
          role="radiogroup"
          aria-label={t("Scope", "范围")}
        >
          {RESEARCH_SCOPES.map((scope) => (
            <button
              key={scope}
              type="button"
              role="radio"
              className="o-radio"
              aria-checked={scope === value}
              onClick={() => {
                onChange(scope);
                setOpen(false);
              }}
            >
              <span>
                <b>{brandScopeLabel(scope, t)}</b>
                <small>
                  {t(
                    RESEARCH_SCOPE_DESCRIPTIONS[scope],
                    SCOPE_DESCRIPTIONS_ZH[scope],
                  )}
                  <span className="bl-scope-eg">
                    {RESEARCH_SCOPE_EXAMPLES[scope]}
                  </span>
                </small>
              </span>
              <CheckIcon aria-hidden />
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
