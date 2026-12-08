import { useLocale } from "@/client/lib/locale";
import { Spinner } from "@/client/components/optic";

/**
 * Space under a long form for its save bar. It opens while there are unsaved
 * edits, so the bar is always in reach and never covers a field, and takes no
 * room otherwise. The same dock and bar as the selection dock.
 */
export function SaveDock({
  count,
  pending,
  onSave,
  onDiscard,
}: {
  /** Fields with unsaved edits. */
  count: number;
  pending: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const { locale, t } = useLocale();
  const open = count > 0 || pending;
  return (
    <div className="o-dock" data-selecting={open ? "" : undefined}>
      <div
        className="o-selbar o-lens o-thick o-cast o-cx-savebar"
        data-glass="bar"
        data-off={open ? undefined : ""}
        role="toolbar"
        aria-label={t("Unsaved changes", "有未保存的更改")}
        aria-hidden={open ? undefined : true}
      >
        <span className="o-count" aria-live="polite">
          <i className="o-cx-dot" aria-hidden />
          <span>
            {pending ? (
              t("Saving", "正在保存")
            ) : (
              <>
                {locale === "zh-CN" ? (
                  <>
                    有 <b>{count}</b> 项未保存的更改
                  </>
                ) : (
                  <>
                    <b>{count}</b> unsaved {count === 1 ? "change" : "changes"}
                  </>
                )}
              </>
            )}
          </span>
        </span>
        <span className="o-bar-sep" aria-hidden />
        <button
          type="button"
          className="o-btn o-btn-quiet"
          disabled={pending}
          tabIndex={open ? undefined : -1}
          onClick={onDiscard}
        >
          {t("Discard", "放弃")}
        </button>
        <button
          type="button"
          className="o-btn o-btn-primary"
          disabled={pending}
          tabIndex={open ? undefined : -1}
          title={t("Save changes (⌘S)", "保存更改（⌘S）")}
          onClick={onSave}
        >
          {pending ? <Spinner size="xs" /> : null}
          {t("Save changes", "保存更改")}
        </button>
      </div>
    </div>
  );
}
