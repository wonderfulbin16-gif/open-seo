import { useLocale } from "@/client/lib/locale";
import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { fmtInt, Spinner, Switch } from "@/client/components/optic";
import {
  refreshSavedKeywordMetrics,
  saveKeywords,
} from "@/serverFunctions/keywords";

/** saveKeywords takes at most this many keywords per call. */
const SAVE_CHUNK_SIZE = 500;

/** Most keywords one import takes; stats for them are fetched in one call. */
const MAX_IMPORT_KEYWORDS = 2000;

/**
 * One keyword per line. A pasted CSV keeps its first column, and a header
 * named "keyword" is skipped.
 */
function parseKeywordList(text: string): string[] {
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const keyword = (line.split(/[,\t]/)[0] ?? "")
      .trim()
      .replace(/^"(.*)"$/, "$1")
      .trim();
    const key = keyword.toLocaleLowerCase();
    if (!keyword || key === "keyword" || key === "keywords" || seen.has(key))
      continue;
    seen.add(key);
    keywords.push(keyword);
  }
  return keywords;
}

/** Paste a list of keywords into this project's saved keywords. */
export function ImportKeywordsDialog({
  projectId,
  onClose,
}: {
  projectId: string;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [tag, setTag] = useState("");
  const [fetchStats, setFetchStats] = useState(true);
  const listId = useId();
  const tagId = useId();
  const statsId = useId();
  const statsNoteId = useId();

  const importMutation = useMutation({
    mutationFn: async (input: {
      keywords: string[];
      tag: string | null;
      fetchStats: boolean;
    }) => {
      const savedKeywordIds: string[] = [];
      for (let i = 0; i < input.keywords.length; i += SAVE_CHUNK_SIZE) {
        const result = await saveKeywords({
          data: {
            projectId,
            keywords: input.keywords.slice(i, i + SAVE_CHUNK_SIZE),
            tags: input.tag ? [input.tag] : undefined,
          },
        });
        savedKeywordIds.push(...result.savedKeywordIds);
      }
      if (input.fetchStats && savedKeywordIds.length > 0) {
        await refreshSavedKeywordMetrics({
          data: { projectId, savedKeywordIds },
        });
      }
      return savedKeywordIds.length;
    },
    onSuccess: (count) => {
      onClose();
      toast.success(`Imported ${count} keyword${count === 1 ? "" : "s"}`);
    },
    // Saved chunks stay saved when a later step fails, so refresh either way.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: ["savedKeywords", projectId] }),
  });
  const pending = importMutation.isPending;

  const keywords = parseKeywordList(text);
  const tooMany = keywords.length > MAX_IMPORT_KEYWORDS;
  const canImport = !pending && keywords.length > 0 && !tooMany;
  const noun = keywords.length === 1 ? "keyword" : "keywords";

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent
        className="o-area-saved-keywords o-sk-dialog gap-0 p-0 sm:max-w-lg"
        showCloseButton={false}
      >
        <div className="o-sk-dialog-head">
          <DialogTitle className="o-sk-dialog-title">
            {t("Import keywords", "导入关键词")}
          </DialogTitle>
          <DialogDescription className="o-dialog-body">
            {t(
              "Paste one keyword per line, or a CSV with keywords in the first column. They’re saved for this project’s country and language.",
              "每行粘贴一个关键词，也可粘贴首列为关键词的 CSV。关键词将按当前项目的国家或地区和语言保存。",
            )}
          </DialogDescription>
        </div>
        <div className="o-sk-form">
          <div className="o-sk-form-field">
            <label className="o-sk-label" htmlFor={listId}>
              {t("Keywords", "关键词")}
            </label>
            <textarea
              id={listId}
              className="o-sk-textarea"
              rows={8}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={"best running shoes\nrunning shoes for flat feet"}
            />
            <p
              className={tooMany ? "o-sk-field-hint o-bad" : "o-sk-field-hint"}
              aria-live="polite"
            >
              {tooMany
                ? `${fmtInt(keywords.length)} keywords. Import up to ${fmtInt(MAX_IMPORT_KEYWORDS)} at a time.`
                : keywords.length === 0
                  ? t(
                      "Duplicates and a “keyword” header row are skipped.",
                      "会跳过重复项和包含「keyword」的表头行。",
                    )
                  : `${fmtInt(keywords.length)} ${noun} to import`}
            </p>
          </div>
          <div className="o-sk-form-field">
            <label className="o-sk-label" htmlFor={tagId}>
              {t("Tag", "标签")} <span className="o-sk-optional">optional</span>
            </label>
            <span className="o-field">
              <input
                id={tagId}
                value={tag}
                maxLength={64}
                onChange={(event) => setTag(event.target.value)}
                placeholder={t("Client list", "客户列表")}
              />
            </span>
          </div>
          <div className="o-toggle-row o-sk-toggle">
            <label htmlFor={statsId}>
              <b>
                {t(
                  "Fetch volume, difficulty and CPC now",
                  "立即获取搜索量、难度和每次点击费用",
                )}
              </b>
              <small id={statsNoteId}>
                {fetchStats
                  ? t(
                      "Uses credits for each keyword.",
                      "每个关键词都会消耗积分。",
                    )
                  : t(
                      "They’re saved without numbers until you update stats.",
                      "关键词将先保存，更新数据后才会显示指标。",
                    )}
              </small>
            </label>
            <Switch
              id={statsId}
              checked={fetchStats}
              onCheckedChange={setFetchStats}
              aria-describedby={statsNoteId}
            />
          </div>
        </div>
        <div className="o-dialog-actions o-sk-dialog-foot">
          <button
            type="button"
            className="o-btn o-btn-quiet"
            disabled={pending}
            onClick={onClose}
          >
            {t("Cancel", "取消")}
          </button>
          <button
            type="button"
            className="o-btn o-btn-primary"
            disabled={!canImport}
            onClick={() =>
              importMutation.mutate({
                keywords,
                tag: tag.trim() || null,
                fetchStats,
              })
            }
          >
            {pending ? <Spinner size="xs" /> : null}
            {pending
              ? t("Importing", "正在导入")
              : keywords.length > 0 && !tooMany
                ? `Import ${fmtInt(keywords.length)} ${noun}`
                : t("Import", "导入")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
