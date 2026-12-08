import { useLocale } from "@/client/lib/locale";
import { researchScopeCopy } from "./researchScopeCopy";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import {
  CaretDownIcon,
  FileIcon,
  FolderOpenIcon,
  GlobeIcon,
  StackIcon,
} from "@phosphor-icons/react";
import { SelectContent, SelectItem } from "@/client/components/ui/select";
import {
  RESEARCH_SCOPES,
  RESEARCH_SCOPE_EXAMPLES,
  type ResearchScope,
} from "@/shared/researchScope";

/** One icon per scope, from the widest (every subdomain) to one page. */
export const SCOPE_ICONS: Record<ResearchScope, typeof GlobeIcon> = {
  subdomains: StackIcon,
  domain: GlobeIcon,
  subfolder: FolderOpenIcon,
  exact_url: FileIcon,
};

/**
 * What part of the site a lookup covers, as a quiet button in the search bar.
 * Each option says what it covers and shows the pattern it matches.
 */
export function ScopePicker({
  value,
  onChange,
}: {
  value: ResearchScope;
  onChange: (scope: ResearchScope) => void;
}) {
  const { locale, t } = useLocale();
  const selected = researchScopeCopy(value, locale);
  const items = RESEARCH_SCOPES.map((scope) => ({
    value: scope,
    label: researchScopeCopy(scope, locale).label,
  }));
  const Icon = SCOPE_ICONS[value];
  return (
    <SelectPrimitive.Root
      items={items}
      value={value}
      onValueChange={(scope) => {
        if (scope != null) onChange(scope);
      }}
    >
      <SelectPrimitive.Trigger
        className="o-btn o-btn-quiet o-dom-scope"
        aria-label={t(`Scope: ${selected.label}`, `范围：${selected.label}`)}
        title={selected.description}
      >
        <Icon aria-hidden />
        {selected.label}
        <CaretDownIcon aria-hidden />
      </SelectPrimitive.Trigger>
      <SelectContent
        align="end"
        alignItemWithTrigger={false}
        sideOffset={10}
        className="o-area-domain o-dom-scope-menu"
      >
        {RESEARCH_SCOPES.map((scope) => {
          const ItemIcon = SCOPE_ICONS[scope];
          const copy = researchScopeCopy(scope, locale);
          return (
            <SelectItem key={scope} value={scope}>
              <ItemIcon aria-hidden />
              <span className="o-dom-scope-text">
                <b>{copy.label}</b>
                <small>{copy.description}</small>
                <code>{RESEARCH_SCOPE_EXAMPLES[scope]}</code>
              </span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </SelectPrimitive.Root>
  );
}
