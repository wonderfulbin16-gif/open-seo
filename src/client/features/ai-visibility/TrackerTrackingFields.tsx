import { useLocale } from "@/client/lib/locale";
import { InfoIcon, WarningIcon } from "@phosphor-icons/react";
import { EngineLabel } from "./EngineLabel";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/client/components/ui/tooltip";
import { ProjectMarketFields } from "@/client/features/projects/ProjectMarketFields";
import {
  AI_UNSUPPORTED_LOCATIONS,
  aiCountryLabel,
  type AiCapability,
  type AiEngine,
  type AiTrackerState,
} from "@/shared/ai-visibility";

export type TrackerDraft = {
  locationCode: number;
  languageCode: string;
  engines: AiEngine[];
  topic: { name: string; prompts: string[] };
};

export const MAX_PROMPTS_PER_ADDITION = 5;

export function TrackerTrackingFields({
  state,
  value,
  onChange,
}: {
  state: AiTrackerState;
  value: TrackerDraft;
  onChange: (value: TrackerDraft) => void;
}) {
  const { t } = useLocale();
  const country = aiCountryLabel(value.locationCode);
  const engineGroup = (
    title: string,
    help: string,
    capabilities: AiCapability[],
  ) => (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        <h3 className="font-semibold">{title}</h3>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label={t(`About ${title.toLowerCase()}`, `关于${title}`)}
                className="text-(--o-ink-2)"
              />
            }
          >
            <InfoIcon className="size-3.5" />
          </TooltipTrigger>
          <TooltipContent>{help}</TooltipContent>
        </Tooltip>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {capabilities.map((capability) => {
          const unavailable = AI_UNSUPPORTED_LOCATIONS[
            capability.engine
          ].includes(value.locationCode);
          return (
            <Tooltip key={capability.engine} disabled={!unavailable}>
              <TooltipTrigger render={<label className="av-engine-opt" />}>
                <span className="o-cbx">
                  <input
                    type="checkbox"
                    checked={value.engines.includes(capability.engine)}
                    disabled={unavailable}
                    onChange={(event) =>
                      onChange({
                        ...value,
                        engines: event.target.checked
                          ? [...value.engines, capability.engine]
                          : value.engines.filter(
                              (engine) => engine !== capability.engine,
                            ),
                      })
                    }
                  />
                  <span />
                </span>
                <span className="font-medium">
                  <EngineLabel
                    engine={capability.engine}
                    label={capability.label}
                  />
                </span>
                {unavailable && (
                  <WarningIcon className="ml-auto size-4 text-(--o-ink-3)" />
                )}
              </TooltipTrigger>
              <TooltipContent>
                {t(
                  `${capability.label} can't collect answers in ${country}.`,
                  `${capability.label} 无法在 ${country} 收集回答。`,
                )}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
  return (
    <section className="space-y-5">
      {engineGroup(
        t("Scraped responses", "采集回答"),
        t(
          "Answers as users see them in each AI app.",
          "收集用户在各 AI 应用中实际看到的回答。",
        ),
        state.capabilities.filter((capability) => !capability.modelApi),
      )}
      {engineGroup(
        t("API responses", "API 回答"),
        t(
          "Answers from each model's API, with web search.",
          "通过各模型的 API 获取回答，并启用网页搜索。",
        ),
        state.capabilities.filter((capability) => capability.modelApi),
      )}
      <ProjectMarketFields
        value={value}
        onChange={(market) =>
          onChange({
            ...value,
            ...market,
            // Drop engines that cannot collect in the new country.
            engines: value.engines.filter(
              (engine) =>
                !AI_UNSUPPORTED_LOCATIONS[engine].includes(market.locationCode),
            ),
          })
        }
      />
    </section>
  );
}
