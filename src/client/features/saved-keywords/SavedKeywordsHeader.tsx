import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { ArrowClockwiseIcon, UploadSimpleIcon } from "@phosphor-icons/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/client/components/ui/dialog";
import { fmtInt, Spinner } from "@/client/components/optic";

/**
 * The page's own actions: bring in a list, or refresh every keyword's numbers
 * (paid, so it asks first).
 */
export function SavedKeywordsHeadActions({
  total,
  refreshing,
  onImport,
  onRefreshMetrics,
}: {
  /** Every saved keyword in the project. */
  total: number;
  refreshing: boolean;
  onImport: () => void;
  onRefreshMetrics: () => void;
}) {
  const { t } = useLocale();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <button
        type="button"
        className="o-btn o-btn-quiet o-sm"
        onClick={onImport}
      >
        <UploadSimpleIcon aria-hidden />
        {t("Import", "导入")}
      </button>
      <button
        type="button"
        className="o-btn o-btn-quiet o-sm"
        title={
          refreshing
            ? t("Updating stats…", "正在更新数据…")
            : t(
                "Fetch new volume, difficulty and CPC for every saved keyword",
                "获取所有已保存关键词的最新搜索量、难度和每次点击费用",
              )
        }
        // Busy, not disabled: the spinner stays at full strength.
        aria-busy={refreshing}
        onClick={() => {
          if (!refreshing) setConfirming(true);
        }}
      >
        {refreshing ? (
          <Spinner size="xs" />
        ) : (
          <ArrowClockwiseIcon aria-hidden />
        )}
        {t("Update stats", "更新数据")}
      </button>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent
          className="o-area-saved-keywords o-sk-dialog gap-0 p-0 sm:max-w-md"
          showCloseButton={false}
        >
          <div className="o-sk-dialog-head">
            <DialogTitle className="o-sk-dialog-title">
              Update stats for {fmtInt(total)}{" "}
              {total === 1 ? "keyword" : "keywords"}?
            </DialogTitle>
            <DialogDescription className="o-dialog-body">
              {t(
                "Volume, difficulty and CPC are fetched again for every saved keyword in this project, including any the filters hide. Each keyword uses credits.",
                "重新获取项目中所有已保存关键词的搜索量、难度和每次点击费用，包括被筛选隐藏的关键词。每个关键词都会消耗积分。",
              )}
            </DialogDescription>
          </div>
          <div className="o-dialog-actions o-sk-dialog-foot">
            <button
              type="button"
              className="o-btn o-btn-quiet"
              onClick={() => setConfirming(false)}
            >
              {t("Cancel", "取消")}
            </button>
            <button
              type="button"
              className="o-btn o-btn-primary"
              onClick={() => {
                setConfirming(false);
                onRefreshMetrics();
              }}
            >
              {t("Update stats", "更新数据")}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
