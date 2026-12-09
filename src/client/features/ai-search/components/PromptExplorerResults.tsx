import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import {
  DataGrid,
  fmtInt,
  PanelHead,
  type GridColumn,
} from "@/client/components/optic";
import { formatModelLabel } from "@/shared/prompt-explorer-labels";
import type {
  PromptExplorerModel,
  PromptExplorerModelResult,
  PromptExplorerResult,
} from "@/types/schemas/ai-search";
import { ago, ModelIcon } from "./marks";
import { Reader } from "./PromptAnswerReader";

/**
 * One prompt's answers. With several models, a comparison opens the page:
 * which answers mention the brand, searched the web, and cite sources. The
 * picked answer reads below it in full, its sources alongside.
 */
export function PromptExplorerResults({
  result,
  projectId,
  onRetry,
  retrying,
}: {
  result: PromptExplorerResult;
  projectId: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  const { locale } = useLocale();
  const first =
    result.results.find((entry) => entry.status === "success") ??
    result.results[0];
  const [picked, setPicked] = useState<PromptExplorerModel | undefined>(
    first?.model,
  );
  const current =
    result.results.find((entry) => entry.model === picked) ?? first;
  if (!current) return null;
  const answered = ago(new Date(result.fetchedAt).getTime(), locale);

  return (
    <>
      {result.results.length > 1 ? (
        <Comparison
          result={result}
          current={current.model}
          onPick={setPicked}
          answered={answered}
        />
      ) : null}
      <Reader
        entry={current}
        brand={result.highlightBrand}
        projectId={projectId}
        answered={result.results.length > 1 ? null : answered}
        onRetry={onRetry}
        retrying={retrying}
      />
    </>
  );
}

function Comparison({
  result,
  current,
  onPick,
  answered,
}: {
  result: PromptExplorerResult;
  current: PromptExplorerModel;
  onPick: (model: PromptExplorerModel) => void;
  answered: string;
}) {
  const { t } = useLocale();
  const brand = result.highlightBrand;
  const columns: GridColumn<PromptExplorerModelResult>[] = [
    {
      id: "model",
      header: t("Model", "模型"),
      width: "minmax(150px, 1fr)",
      cell: (entry) => (
        <span className="pe-model">
          <ModelIcon k={entry.model} />
          <b>{formatModelLabel(entry.model)}</b>
          {entry.status === "success" ? (
            entry.modelName ? (
              <span className="pe-model-id">{entry.modelName}</span>
            ) : null
          ) : entry.errorCode === "UNSUPPORTED_COUNTRY" ? (
            <span className="pe-state">{t("Skipped", "已跳过")}</span>
          ) : (
            <span className="pe-state pe-bad">
              {t("Didn't answer", "未回答")}
            </span>
          )}
        </span>
      ),
    },
    ...(brand
      ? [
          {
            id: "brand",
            header: t("Brand mentioned", "提及品牌"),
            width: "minmax(100px, 200px)",
            help: t(
              `Whether the answer's text mentions ${brand}`,
              `回答正文是否提及 ${brand}`,
            ),
            cell: (entry: PromptExplorerModelResult) =>
              entry.status !== "success" || entry.brandMentioned == null ? (
                <span className="o-nil">–</span>
              ) : entry.brandMentioned ? (
                <span className="pe-yes">
                  <CheckIcon aria-hidden />
                  {t("Yes", "是")}
                </span>
              ) : (
                <span className="pe-no">{t("No", "否")}</span>
              ),
          },
        ]
      : []),
    {
      id: "web",
      header: t("Web search", "网页搜索"),
      width: "132px",
      hideBelow: 560,
      cell: (entry) =>
        entry.status !== "success" ? (
          <span className="o-nil">–</span>
        ) : entry.webSearch ? (
          t("Searched", "已搜索")
        ) : (
          <span className="pe-no">{t("Didn't search", "未搜索")}</span>
        ),
    },
    {
      id: "sources",
      header: t("Sources", "来源"),
      width: "80px",
      align: "end",
      cell: (entry) =>
        entry.status !== "success" ? (
          <span className="o-nil">–</span>
        ) : entry.citations.length === 0 ? (
          <span className="o-nil">0</span>
        ) : (
          fmtInt(entry.citations.length)
        ),
    },
  ];

  return (
    <section
      className="o-panel pe-compare o-thick o-cast"
      aria-labelledby="answers-title"
    >
      <PanelHead
        id="answers-title"
        title={t("Answers", "回答")}
        count={result.results.length}
        actions={
          <span className="pe-when">
            {t(`Answered ${answered}`, `${answered}回答`)}
          </span>
        }
      />
      <DataGrid
        label={t("Answers by model", "按模型显示回答")}
        columns={columns}
        rows={result.results}
        getRowId={(entry) => entry.model}
        currentRowId={current}
        onRowOpen={(entry) => onPick(entry.model)}
      />
    </section>
  );
}
