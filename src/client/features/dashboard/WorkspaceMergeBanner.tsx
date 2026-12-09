import { useLocale } from "@/client/lib/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { WarningIcon } from "@phosphor-icons/react";
import { Spinner } from "@/client/components/optic";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import {
  getWorkspaceMergeStatus,
  mergeLegacyWorkspaces,
} from "@/serverFunctions/workspace";

// Shown on self-hosted Cloudflare Access deployments that still have per-user
// workspaces from before the shared workspace existed. The server decides
// visibility (AUTH_MODE is a runtime var there); hosted builds skip the query
// entirely since the mode is known at build time.
export function WorkspaceMergeBanner() {
  const { t } = useLocale();
  const queryClient = useQueryClient();

  const statusQuery = useQuery({
    queryKey: ["workspaceMergeStatus"],
    queryFn: () => getWorkspaceMergeStatus(),
    enabled: !usesBetterAuthClient(),
  });

  const mergeMutation = useMutation({
    mutationFn: () => mergeLegacyWorkspaces(),
    onSuccess: ({ mergedWorkspaces }) => {
      toast.success(
        t(
          `Migrated ${mergedWorkspaces} organization${mergedWorkspaces === 1 ? "" : "s"} into the shared organization.`,
          `已将 ${mergedWorkspaces} 个组织迁移到共享组织。`,
        ),
      );
      // The merge changes projects, connections, and the banner's own status —
      // refetch everything rather than enumerating keys.
      void queryClient.invalidateQueries();
    },
  });

  if (!statusQuery.data || statusQuery.data.legacyWorkspaceCount === 0) {
    return null;
  }

  return (
    <section
      className="o-panel o-thick o-cast o-dash-merge"
      role="region"
      aria-label={t("Shared workspace migration", "共享工作区迁移")}
    >
      <span className="o-dash-merge-ic">
        <WarningIcon aria-hidden />
      </span>
      <div>
        <p>
          {t(
            "When self-hosting on Cloudflare, there was a bug where each user had their own workspace. It was intended for all users to be in one workspace. Clicking the button below will migrate everyone's previous work into this shared workspace.",
            "此前 Cloudflare 自托管实例错误地为每个用户建立了独立工作区。点击下方按钮可将所有用户之前的工作迁移到同一个共享工作区。",
          )}
        </p>
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          disabled={mergeMutation.isPending}
          onClick={() => mergeMutation.mutate()}
        >
          {mergeMutation.isPending ? <Spinner size="xs" /> : null}
          {mergeMutation.isPending
            ? t("Migrating…", "正在迁移…")
            : t("Migrate organizations", "迁移组织")}
        </button>
      </div>
    </section>
  );
}
