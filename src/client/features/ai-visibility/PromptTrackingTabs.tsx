import { useLocale } from "@/client/lib/locale";
import { useNavigate } from "@tanstack/react-router";
import { Seg } from "@/client/components/optic";

export const PROMPT_TRACKING_TABS = [
  { value: "prompts", label: "Prompts", chineseLabel: "提示词" },
  { value: "competitors", label: "Competitors", chineseLabel: "竞争对手" },
  { value: "citations", label: "Citations", chineseLabel: "引用" },
] as const;
export type PromptTrackingTab = (typeof PROMPT_TRACKING_TABS)[number]["value"];

/**
 * Switches the tracking page's main panel between prompts, competitors and
 * citations. It sits where the panel's title would, and the view is kept in
 * the URL.
 */
export function ViewSwitch({
  projectId,
  tab,
  counts,
}: {
  projectId: string;
  tab: PromptTrackingTab;
  counts: Partial<Record<PromptTrackingTab, number>>;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  return (
    <Seg
      label={t("View", "查看")}
      value={tab}
      onChange={(next) =>
        void navigate({
          to: "/p/$projectId/ai-visibility",
          params: { projectId },
          // Like other tabbed pages, Back leaves the page.
          replace: true,
          search: { tab: next === "prompts" ? undefined : next },
        })
      }
      options={PROMPT_TRACKING_TABS.map((item) => ({
        value: item.value,
        label: (
          <>
            {t(item.label, item.chineseLabel)}
            {counts[item.value] != null ? (
              <span className="av-seg-count">{counts[item.value]}</span>
            ) : null}
          </>
        ),
      }))}
    />
  );
}
