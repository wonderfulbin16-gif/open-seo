import { useLocale } from "@/client/lib/locale";
import {
  ArchiveIcon,
  DotsThreeIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
} from "@phosphor-icons/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";

/** The menu at the end of a prompt or topic row in the tracked prompts table. */
export function PromptActionsMenu({
  label,
  kind,
  paused,
  scheduled,
  pending,
  onEdit,
  onTogglePause,
  onArchive,
}: {
  label: string;
  kind: "prompt" | "topic";
  paused: boolean;
  /** Pausing only skips scheduled runs, so it needs a schedule. */
  scheduled: boolean;
  pending: boolean;
  onEdit?: () => void;
  onTogglePause: () => void;
  onArchive: () => void;
}) {
  const { t } = useLocale();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="o-btn o-btn-quiet o-sm o-icon-btn"
            aria-label={label}
          />
        }
      >
        <DotsThreeIcon aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {onEdit && (
          <DropdownMenuItem onClick={onEdit}>
            <PencilSimpleIcon />
            {kind === "topic"
              ? t("Rename topic", "重命名主题")
              : t("Edit prompt", "编辑提示词")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          disabled={pending || (!paused && !scheduled)}
          onClick={onTogglePause}
        >
          {paused ? <PlayIcon /> : <PauseIcon />}
          {paused ? `Resume ${kind}` : `Pause ${kind}`}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          disabled={pending}
          onClick={onArchive}
        >
          <ArchiveIcon />
          {t("Archive", "归档")} {kind}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
