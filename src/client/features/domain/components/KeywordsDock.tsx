import { useLocale } from "@/client/lib/locale";
import { useQueryClient } from "@tanstack/react-query";
import { BookmarkSimpleIcon, CopyIcon } from "@phosphor-icons/react";
import {
  copyLines,
  ExportMenu,
  fmtInt,
  SelectionDock,
  Spinner,
} from "@/client/components/optic";
import { saveSelectedKeywords } from "@/client/features/domain/domainActions";
import { useSaveKeywordsMutation } from "@/client/features/domain/mutations";
import type { KeywordRow } from "@/client/features/domain/types";
import { keywordsToTable } from "@/client/features/domain/utils";
import { exportRows } from "@/client/lib/exportRows";

/** The selection bar for Top keywords: save, export or copy what's selected. */
export function KeywordsDock({
  projectId,
  target,
  locationCode,
  canSave,
  selected,
  onChange,
}: {
  projectId: string;
  target: string;
  /** The market the rows came from, saved with their metrics. */
  locationCode: number | undefined;
  canSave: boolean;
  selected: Map<string, KeywordRow>;
  onChange: (next: Map<string, KeywordRow>) => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const saveMutation = useSaveKeywordsMutation({ projectId, queryClient });
  const rows = [...selected.values()];
  const count = rows.length;

  return (
    <SelectionDock
      count={count}
      // The table's header checkbox selects the whole page.
      total={count}
      onClear={() => onChange(new Map())}
    >
      <button
        type="button"
        className="o-btn o-btn-quiet"
        disabled={!canSave || saveMutation.isPending}
        title={
          canSave
            ? undefined
            : t("Nothing to save for this lookup", "此次查询没有可保存的数据")
        }
        onClick={() =>
          saveSelectedKeywords({
            selectedKeywords: new Set(selected.keys()),
            filteredKeywords: rows,
            save: saveMutation.mutate,
            projectId,
            locationCode,
          })
        }
      >
        {saveMutation.isPending ? (
          <Spinner size="xs" />
        ) : (
          <BookmarkSimpleIcon aria-hidden />
        )}
        <span className="o-t">{t("Save", "保存")}</span>
      </button>
      <ExportMenu
        trigger="dock"
        label={`Export ${fmtInt(count)} selected ${count === 1 ? "keyword" : "keywords"}`}
        onExport={(format) =>
          void exportRows({
            format,
            feature: "domain_overview",
            ...keywordsToTable(rows),
            filename: `${target.replaceAll("/", "-")}-selected-keywords`,
            scope: "selection",
          })
        }
      />
      <button
        type="button"
        className="o-btn o-btn-quiet"
        onClick={() => void copyLines(rows.map((row) => row.keyword))}
      >
        <CopyIcon aria-hidden />
        <span className="o-t">{t("Copy", "复制")}</span>
      </button>
    </SelectionDock>
  );
}
