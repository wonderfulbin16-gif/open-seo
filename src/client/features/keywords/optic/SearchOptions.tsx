import { useLocale } from "@/client/lib/locale";
import { useId } from "react";
import { CheckIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/client/components/ui/popover";
import {
  RESULT_LIMITS,
  type KeywordMode,
} from "@/client/features/keywords/keywordResearchTypes";
import { isLabsLocationCode } from "@/client/features/keywords/locations";
import type { KeywordResearchControllerState } from "@/client/features/keywords/page/types";
import { Seg, Switch } from "@/client/components/optic";

const GOOGLE_ADS_ONLY_NOTE =
  "Not available for countries served from Google Ads data.";

/** The settings most people leave at their defaults. They apply to the next search. */
export function SearchOptions({
  controller,
}: {
  controller: KeywordResearchControllerState;
}) {
  const { t } = useLocale();
  const modeItems: { value: KeywordMode; label: string; help: string }[] = [
    {
      value: "auto",
      label: t("Auto", "自动"),
      help: t(
        "Phrase matches and category ideas, blended",
        "混合短语匹配和同主题建议",
      ),
    },
    {
      value: "suggestions",
      label: t("Phrase match", "短语匹配"),
      help: t("Keywords that contain your words", "包含你输入的词的关键词"),
    },
    {
      value: "ideas",
      label: t("Category ideas", "同主题建议"),
      help: t(
        "Keywords from the same topic category",
        "属于同一主题类别的关键词",
      ),
    },
    {
      value: "related",
      label: t("People also search for", "用户还搜索"),
      help: t("Searches Google shows as related", "Google 显示的相关搜索"),
    },
  ];
  const {
    controlsForm,
    preferredGroupKeywords: groupKeywords,
    setPreferredGroupKeywords: setGroupKeywords,
  } = controller;
  const clickstreamId = useId();
  const groupId = useId();

  return (
    <controlsForm.Subscribe selector={(state) => state.values}>
      {(values) => {
        // Google-Ads-only countries ignore source, clickstream and grouping.
        const labs = isLabsLocationCode(values.locationCode);
        const local = Boolean(values.locationName);
        // Options that don't apply to this search don't count.
        const changedCount = [
          values.resultLimit !== RESULT_LIMITS[0],
          labs && values.mode !== "auto",
          labs && !local && values.clickstream,
          labs && groupKeywords,
        ].filter(Boolean).length;

        return (
          <Popover>
            <PopoverTrigger
              render={
                <button
                  type="button"
                  className="o-btn o-btn-quiet"
                  aria-label={
                    changedCount > 0
                      ? t(
                          `Search options, ${changedCount} changed`,
                          `搜索选项，已更改 ${changedCount} 项`,
                        )
                      : t("Search options", "搜索选项")
                  }
                />
              }
            >
              <SlidersHorizontalIcon aria-hidden />
              <span className="o-lbl">{t("Options", "选项")}</span>
              {changedCount > 0 ? (
                <span className="o-badge">{changedCount}</span>
              ) : null}
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={10} className="o-pop gap-0">
              <div className="o-pop-h">
                <b>{t("Search options", "搜索选项")}</b>
                <span>{t("Apply to your next search", "应用到下次搜索")}</span>
              </div>

              <div className="o-pop-field">
                <span className="o-pop-label">
                  {t("Keyword ideas to fetch", "获取关键词建议的数量")}
                </span>
                <controlsForm.Field name="resultLimit">
                  {(field) => (
                    <Seg
                      block
                      label={t(
                        "Keyword ideas to fetch",
                        "获取关键词建议的数量",
                      )}
                      value={field.state.value}
                      onChange={(limit) => field.handleChange(limit)}
                      options={RESULT_LIMITS.map((limit) => ({
                        value: limit,
                        label: `${limit}`,
                      }))}
                    />
                  )}
                </controlsForm.Field>
              </div>

              <div className="o-pop-field">
                <span className="o-pop-label" id={`${clickstreamId}-source`}>
                  {t("Keyword source", "关键词来源")}
                  {labs
                    ? ""
                    : ` · ${t(GOOGLE_ADS_ONLY_NOTE, "使用 Google Ads 数据的国家或地区不支持此选项。")}`}
                </span>
                <controlsForm.Field name="mode">
                  {(field) => (
                    <div
                      className="o-radio-list"
                      role="radiogroup"
                      aria-labelledby={`${clickstreamId}-source`}
                    >
                      {modeItems.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          role="radio"
                          className="o-radio"
                          aria-checked={
                            labs
                              ? field.state.value === item.value
                              : item.value === "auto"
                          }
                          disabled={!labs}
                          onClick={() => field.handleChange(item.value)}
                        >
                          <span>
                            <b>{item.label}</b>
                            <small>{item.help}</small>
                          </span>
                          <CheckIcon aria-hidden />
                        </button>
                      ))}
                    </div>
                  )}
                </controlsForm.Field>
              </div>

              <div className="o-pop-sep" />

              <controlsForm.Field name="clickstream">
                {(field) => (
                  <ToggleRow
                    id={clickstreamId}
                    label={t(
                      "Clickstream-refined volumes",
                      "根据点击流调整的搜索量",
                    )}
                    help={
                      !labs
                        ? t(
                            GOOGLE_ADS_ONLY_NOTE,
                            "使用 Google Ads 数据的国家或地区不支持此选项。",
                          )
                        : local
                          ? t(
                              "Not available for local results.",
                              "本地搜索结果不支持此功能。",
                            )
                          : t(
                              "Google reports one combined volume for similar keywords. This estimates each keyword's own. Uses 2× the credits.",
                              "Google 会合并类似关键词的搜索量。此选项估算每个关键词的独立搜索量，消耗双倍积分。",
                            )
                    }
                    // The saved choice returns when the option applies again.
                    checked={labs && !local && field.state.value}
                    disabled={!labs || local}
                    onChange={(checked) => field.handleChange(checked)}
                  />
                )}
              </controlsForm.Field>
              <ToggleRow
                id={groupId}
                label={t("Group similar keywords", "合并类似关键词")}
                help={
                  labs
                    ? t(
                        "Keywords that share one reported volume sit under the first of them.",
                        "共享搜索量的关键词会归在其中第一个关键词下。",
                      )
                    : t(
                        GOOGLE_ADS_ONLY_NOTE,
                        "使用 Google Ads 数据的国家或地区不支持此选项。",
                      )
                }
                checked={labs && groupKeywords}
                disabled={!labs}
                onChange={setGroupKeywords}
              />
            </PopoverContent>
          </Popover>
        );
      }}
    </controlsForm.Subscribe>
  );
}

function ToggleRow({
  id,
  label,
  help,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="o-toggle-row" data-disabled={disabled ? "" : undefined}>
      <span>
        <b id={`${id}-label`}>{label}</b>
        <small id={`${id}-help`}>{help}</small>
      </span>
      <Switch
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}
