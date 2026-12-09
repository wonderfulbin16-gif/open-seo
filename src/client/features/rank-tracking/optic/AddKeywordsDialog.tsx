import { useLocale } from "@/client/lib/locale";
import { useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Checkbox, Spinner } from "@/client/components/optic";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { addTrackingKeywords } from "@/serverFunctions/rank-tracking";
import { MAX_TRACKED_KEYWORD_LENGTH } from "@/shared/rank-tracking";
import type { RankTrackingConfig } from "@/types/schemas/rank-tracking";

export type AddKeywordsResult = {
  added: number;
  overLimit?: { limit: number; notAdded: number };
  checkTriggered: boolean;
  checkScheduledSoon: boolean;
};

function parseLines(text: string) {
  return [
    ...new Set(
      text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    ),
  ];
}

/** Paste keywords, one per line. They join the tracker and its next check. */
export function AddKeywordsDialog({
  open,
  config,
  projectId,
  onClose,
  onAdded,
}: {
  open: boolean;
  config: RankTrackingConfig;
  projectId: string;
  onClose: () => void;
  onAdded: (result: AddKeywordsResult) => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        className="o-area-rank-tracking rt-dialog gap-5 p-6 sm:max-w-lg"
        showCloseButton={false}
      >
        {open ? (
          <AddKeywordsForm
            config={config}
            projectId={projectId}
            onClose={onClose}
            onAdded={onAdded}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function AddKeywordsForm({
  config,
  projectId,
  onClose,
  onAdded,
}: {
  config: RankTrackingConfig;
  projectId: string;
  onClose: () => void;
  onAdded: (result: AddKeywordsResult) => void;
}) {
  const { t } = useLocale();
  const id = useId();
  const [text, setText] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const lines = parseLines(text);
  const tooLong = lines.filter(
    (line) => line.length > MAX_TRACKED_KEYWORD_LENGTH,
  );
  const mutation = useMutation({
    mutationFn: (keywords: string[]) =>
      addTrackingKeywords({
        data: { projectId, configId: config.id, keywords, matchCase },
      }),
    onSuccess: onAdded,
  });

  const submit = () => {
    if (lines.length === 0 || tooLong.length > 0 || mutation.isPending) return;
    mutation.mutate(lines);
  };

  return (
    <form
      className="rt-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="rt-dialog-head">
        <DialogTitle>{t("Add keywords", "添加关键词")}</DialogTitle>
        <DialogDescription className="o-dialog-body">
          To {config.domain}. They're checked on the next run.
        </DialogDescription>
      </div>
      <div className="rt-field">
        <label className="rt-label" htmlFor={`${id}-kw`}>
          {t("Keywords", "关键词")}
        </label>
        <textarea
          id={`${id}-kw`}
          className="rt-textarea"
          rows={7}
          autoFocus
          placeholder={"best running shoes\nrunning shoes for flat feet"}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              submit();
            }
          }}
          aria-describedby={`${id}-hint`}
          aria-invalid={tooLong.length > 0 || undefined}
        />
        <p
          className="rt-hint"
          id={`${id}-hint`}
          data-tone={tooLong.length > 0 ? "bad" : undefined}
        >
          {tooLong.length > 0
            ? `Keywords can be ${MAX_TRACKED_KEYWORD_LENGTH} characters at most. ${tooLong.length === 1 ? "One is" : `${tooLong.length} are`} longer.`
            : lines.length > 0
              ? `${lines.length} ${lines.length === 1 ? "keyword" : "keywords"}, one per line.`
              : t("One per line.", "每行一个。")}
        </p>
      </div>
      {/* The checkbox stops its own clicks, so the row toggles only once. */}
      <div
        className="rt-check-row"
        title={t(
          "Google can return different results for a capitalized brand name",
          "Google 对大小写不同的品牌名称可能返回不同结果",
        )}
        onClick={() => setMatchCase((current) => !current)}
      >
        <Checkbox
          label={t("Match case", "区分大小写")}
          checked={matchCase}
          onChange={(next) => setMatchCase(next)}
        />
        <span>
          <b>{t("Match case", "区分大小写")}</b>
          <small>
            {t(
              "Track exactly as typed instead of lowercasing.",
              "按输入的原始大小写跟踪。",
            )}
          </small>
        </span>
      </div>
      {mutation.isError ? (
        <p className="rt-hint" data-tone="bad" role="alert">
          {getStandardErrorMessage(
            mutation.error,
            t("Couldn't add these keywords.", "无法添加这些关键词。"),
          )}
        </p>
      ) : null}
      <div className="o-dialog-actions">
        <button type="button" className="o-btn o-btn-quiet" onClick={onClose}>
          {t("Cancel", "取消")}
        </button>
        <button
          type="submit"
          className="o-btn o-btn-primary"
          disabled={
            lines.length === 0 || tooLong.length > 0 || mutation.isPending
          }
        >
          {mutation.isPending ? <Spinner size="xs" /> : null}
          {lines.length > 1
            ? `Add ${lines.length} keywords`
            : t("Add keyword", "添加关键词")}
        </button>
      </div>
    </form>
  );
}
