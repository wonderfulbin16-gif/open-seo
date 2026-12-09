import { useLocale } from "@/client/lib/locale";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/client/components/ui/tooltip";

/**
 * Marks a number that covers the whole domain under a URL scope, so a
 * page-scoped lookup never reads as if the number belonged to that page.
 */
export function DomainLevelBadge({ tooltip }: { tooltip: string }) {
  const { t } = useLocale();
  return (
    <Tooltip>
      <TooltipTrigger
        delay={150}
        render={<button type="button" className="bl-domain-tag" />}
      >
        {t("Whole domain", "整个域名")}
      </TooltipTrigger>
      <TooltipContent className="max-w-72">{tooltip}</TooltipContent>
    </Tooltip>
  );
}
