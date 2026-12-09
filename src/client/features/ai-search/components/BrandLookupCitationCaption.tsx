import { useLocale } from "@/client/lib/locale";
import { formatPlatformLabel } from "@/client/features/ai-search/platformLabels";
import { ModelIcon } from "./marks";

export function BrandLookupCitationCaption({
  onPages,
  isUrlScoped,
  resolvedTarget,
  platform,
}: {
  onPages: boolean;
  isUrlScoped: boolean;
  resolvedTarget: string;
  platform: Parameters<typeof formatPlatformLabel>[0] | null;
}) {
  const { t } = useLocale();
  return (
    <p className="bl-caption">
      <span>
        {onPages ? (
          <>
            {isUrlScoped
              ? t("Cited pages within ", "此范围内的引用页面：")
              : t("Pages cited alongside ", "同时获得引用的页面：")}
            <b>{resolvedTarget}</b>
            {isUrlScoped
              ? t(
                  ". Example prompts come from the fetched sample.",
                  "。提示词来自抽样数据。",
                )
              : t(
                  " in AI answers. Example prompts come from the fetched sample.",
                  "。提示词来自 AI 回答的抽样数据。",
                )}
          </>
        ) : (
          <>
            {t(
              "A fetched sample of prompts whose AI answer cited ",
              "AI 回答引用以下内容的抽样提示词：",
            )}
            {isUrlScoped ? t("a page within ", "此范围内的页面 ") : null}
            <b>{resolvedTarget}</b>
            {isUrlScoped
              ? t(".", "。")
              : t(" in its text or sources.", "。引用出现在回答正文或来源中。")}
          </>
        )}
      </span>
      {platform ? (
        <span className="bl-caption-platform">
          <ModelIcon k={platform} />
          {formatPlatformLabel(platform)}
        </span>
      ) : null}
    </p>
  );
}
