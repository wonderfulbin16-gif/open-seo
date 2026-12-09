import { useLocale } from "@/client/lib/locale";
import type { ReactNode } from "react";
import { XIcon } from "@phosphor-icons/react";
import { fmtInt } from "./format";

/**
 * Space under the page for the selection bar. It opens while rows are
 * selected, so the bar never covers a row, and takes no room otherwise.
 * Put it in `PageFrame`'s `dock`. Actions are `o-btn o-btn-quiet` buttons with
 * an icon and an `o-t` label (the label hides on phones).
 */
export function SelectionDock({
  count,
  total,
  noun = { one: "selected", many: "selected" },
  onSelectAll,
  onClear,
  children,
}: {
  count: number;
  /** All rows the selection could grow to; shows "Select all N" when larger. */
  total: number;
  noun?: { one: string; many: string };
  onSelectAll?: () => void;
  onClear: () => void;
  children: ReactNode;
}) {
  const { t } = useLocale();
  const selecting = count > 0;
  return (
    <div className="o-dock" data-selecting={selecting ? "" : undefined}>
      <div
        className="o-selbar o-lens o-thick o-cast"
        data-glass="bar"
        data-off={selecting ? undefined : ""}
        role="toolbar"
        aria-label={t("Selection", "选择项")}
        aria-hidden={selecting ? undefined : true}
      >
        <span className="o-count" aria-live="polite">
          <b>{fmtInt(count)}</b>{" "}
          {t(count === 1 ? noun.one : noun.many, "项已选中")}
        </span>
        {onSelectAll && count < total ? (
          <button type="button" className="o-link" onClick={onSelectAll}>
            {t(`Select all ${fmtInt(total)}`, `全选 ${fmtInt(total)} 项`)}
          </button>
        ) : null}
        <span className="o-bar-sep" aria-hidden />
        {children}
        <span className="o-bar-sep" aria-hidden />
        <button
          type="button"
          className="o-btn o-btn-quiet o-icon-btn"
          aria-label={t("Clear selection", "清除选择")}
          onClick={onClear}
        >
          <XIcon aria-hidden />
        </button>
      </div>
    </div>
  );
}
