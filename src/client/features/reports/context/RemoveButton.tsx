import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { TrashIcon } from "@phosphor-icons/react";

/**
 * Two-step remove for a row: the trash icon swaps to Cancel and Remove in
 * place, so a stray click destroys nothing and no dialog is needed.
 */
export function RemoveButton({
  label,
  confirmLabel,
  pending,
  onConfirm,
}: {
  /** The trash button's accessible name, for example "Remove example.com". */
  label: string;
  confirmLabel?: string;
  pending: boolean;
  onConfirm: () => void;
}) {
  const { t } = useLocale();
  const actionLabel = confirmLabel ?? t("Remove", "移除");
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <span className="o-cx-confirm">
        <button
          type="button"
          className="o-btn o-btn-quiet o-sm"
          onClick={() => setConfirming(false)}
        >
          {t("Cancel", "取消")}
        </button>
        <button
          type="button"
          className="o-btn o-btn-secondary o-btn-danger o-sm"
          // The confirm takes focus, so Enter confirms and Tab can back out.
          autoFocus
          disabled={pending}
          aria-label={label}
          onClick={() => {
            setConfirming(false);
            onConfirm();
          }}
        >
          {actionLabel}
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      className="o-btn o-btn-quiet o-sm o-icon-btn"
      disabled={pending}
      aria-label={label}
      title={actionLabel}
      onClick={() => setConfirming(true)}
    >
      <TrashIcon aria-hidden />
    </button>
  );
}
