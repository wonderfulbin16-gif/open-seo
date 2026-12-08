import { useLocale } from "@/client/lib/locale";
import { useId } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, ArrowSquareOutIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { ConfirmAction, Switch } from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { formatRelativeTime } from "@/client/lib/relative-time";
import {
  shareReport,
  unshareReport,
  type ReportListItem,
} from "@/serverFunctions/reports";
import { sharePath } from "@/shared/report-share";
import { reportQueryKey, reportsQueryKey } from "./shared";
import { copyText } from "@/client/lib/clipboard";

/** Reports have no version history and no undo, so deletes are confirmed by name. */
export function DeleteReportDialog({
  title,
  pending,
  onClose,
  onConfirm,
}: {
  title: string;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t } = useLocale();
  return (
    <ConfirmAction
      title={t(`Delete “${title}”?`, `删除“${title}”？`)}
      confirmLabel={t("Delete report", "删除报告")}
      pending={pending}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      {t(
        "The report and any public link to it are gone for good. This cannot be undone.",
        "删除后，此报告及其公开链接将永久失效。",
      )}
    </ConfirmAction>
  );
}

/**
 * The public-link toggle. The link is built from the browser's own origin, so
 * the same report shares correctly from app.openseo.so and from a self-hosted
 * hostname without the server knowing either.
 */
export function ShareReportDialog({
  report,
  onClose,
}: {
  report: Pick<
    ReportListItem,
    "id" | "projectId" | "title" | "shareToken" | "sharedAt"
  >;
  onClose: () => void;
}) {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const id = useId();
  const { projectId, id: reportId } = report;
  // Share and unshare in one mutation, keyed by the state the toggle is moving
  // to. The response goes straight into the report query so the link shows
  // without waiting for a refetch; the list is invalidated because its rows
  // carry the same metadata.
  const mutation = useMutation({
    meta: { errorToast: false },
    mutationFn: (shared: boolean) =>
      shared
        ? shareReport({ data: { projectId, reportId } })
        : unshareReport({ data: { projectId, reportId } }),
    onSuccess: (result) => {
      // No client event: the service captures report:shared and
      // report:unshared server-side, and a second one would double the count.
      queryClient.setQueryData(
        reportQueryKey(projectId, reportId),
        (previous: ReportListItem | undefined) =>
          previous ? { ...previous, ...result } : previous,
      );
      void queryClient.invalidateQueries({
        queryKey: reportsQueryKey(projectId),
      });
    },
  });
  const shared = Boolean(report.shareToken);
  const url = report.shareToken
    ? `${window.location.origin}${sharePath(report.shareToken)}`
    : "";

  const copy = async () => {
    try {
      await copyText(url);
      toast.success(t("Link copied", "已复制链接"));
    } catch {
      toast.error(t("Couldn't copy to the clipboard", "无法复制到剪贴板"));
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="o-area-reports-pop gap-5 p-6 sm:max-w-lg"
        showCloseButton={false}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <DialogTitle className="o-rp-dlg-title">
            {t("Share report", "分享报告")}
          </DialogTitle>
          <DialogDescription className="o-dialog-body truncate">
            {report.title}
          </DialogDescription>
        </div>

        <div className="o-rp-share">
          <div className="o-toggle-row">
            <span>
              <b id={`${id}-label`}>{t("Public link", "公开链接")}</b>
              <small id={`${id}-help`}>
                {shared
                  ? t(
                      "Anyone with the link can read it. No sign-in needed.",
                      "拥有链接的任何人均可阅读，无需登录。",
                    )
                  : t(
                      "Only members of your organization can open it. A link that was open can keep loading for up to a minute.",
                      "仅组织成员可以打开。之前已打开的链接最多会再保持可用一分钟。",
                    )}
              </small>
            </span>
            {/* The toggle follows the click while the request is in flight;
                a switch that sits in its old position reads as broken. */}
            <Switch
              id={id}
              aria-labelledby={`${id}-label`}
              aria-describedby={`${id}-help`}
              checked={mutation.isPending ? mutation.variables : shared}
              disabled={mutation.isPending}
              onCheckedChange={(checked) => mutation.mutate(checked)}
            />
          </div>

          {shared ? (
            <div className="o-rp-share-link">
              <div className="o-rp-share-row">
                <div className="o-field">
                  <input
                    readOnly
                    value={url}
                    aria-label={t("Share link", "分享链接")}
                    onFocus={(event) => event.target.select()}
                  />
                </div>
                <a
                  className="o-btn o-btn-secondary o-icon-btn"
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t("Open link", "打开链接")}
                  title={t("Open link", "打开链接")}
                >
                  <ArrowSquareOutIcon aria-hidden />
                </a>
                <button
                  type="button"
                  className="o-btn o-btn-primary"
                  onClick={() => void copy()}
                >
                  <CopyIcon aria-hidden />
                  {t("Copy link", "复制链接")}
                </button>
              </div>
              <p className="o-rp-share-note">
                {t(
                  "Shows the latest saved version. Hidden from search engines.",
                  "显示最近一次保存的版本。搜索引擎无法索引。",
                )}
                {report.sharedAt
                  ? t(
                      ` Link created ${formatRelativeTime(report.sharedAt, locale)}.`,
                      `链接创建于${formatRelativeTime(report.sharedAt, locale)}。`,
                    )
                  : ""}
              </p>
            </div>
          ) : null}
        </div>

        {/* In place rather than a toast: the message belongs next to the
            toggle that would not move. */}
        {mutation.isError ? (
          <p className="o-rp-error" role="alert">
            {getStandardErrorMessage(
              mutation.error,
              t("Failed to update sharing", "无法更新分享设置"),
            )}
          </p>
        ) : null}

        <div className="o-dialog-actions">
          <button type="button" className="o-btn o-btn-quiet" onClick={onClose}>
            {t("Done", "完成")}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
