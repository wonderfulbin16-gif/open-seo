import { useLocale } from "@/client/lib/locale";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { Btn, GlassDialog } from "@/client/components/optic";
import {
  getGoogleAccountRemovalImpact,
  removeGoogleAccount,
} from "@/serverFunctions/googleAccounts";

export function GoogleAccountRemovalDialog({
  provider,
  accountId,
  label,
  onClose,
  onRemoved,
}: {
  provider: "gsc" | "ga4";
  accountId: string;
  label: string;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const impact = useQuery({
    queryKey: ["googleAccountRemovalImpact", provider, accountId],
    queryFn: () =>
      getGoogleAccountRemovalImpact({ data: { provider, accountId } }),
    staleTime: 0,
    gcTime: 0,
  });
  const removal = useMutation({
    meta: { errorToast: false },
    mutationFn: () =>
      removeGoogleAccount({ data: { provider, accountId, confirmed: true } }),
    onSuccess: async () => {
      const keys =
        provider === "gsc"
          ? [
              "gscConnection",
              "gscSites",
              "gscGrantStatus",
              "searchPerformance",
              "searchPerformanceTable",
              "dashboardGscReport",
              "dashboardActivation",
            ]
          : [
              "ga4Connection",
              "ga4Properties",
              "dashboardGa4Report",
              "dashboardActivation",
            ];
      await Promise.all(
        keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
      toast.success(t("Google account removed", "已移除 Google 账号"));
      onRemoved();
    },
  });
  const name = provider === "gsc" ? "Search Console" : "Google Analytics";
  return (
    <GlassDialog
      size="sm"
      title={t("Remove Google account?", "移除 Google 账号？")}
      description={
        <>
          {t("This removes the account’s ", "此操作将移除此账号的 ")}
          {name}
          {t(
            " connection from OpenSEO. You can reconnect it anytime.",
            " 与 OpenSEO 的连接。你可以随时重新连接。",
          )}
        </>
      }
      busy={removal.isPending}
      onClose={onClose}
      actions={
        <>
          <Btn variant="quiet" disabled={removal.isPending} onClick={onClose}>
            {t("Cancel", "取消")}
          </Btn>
          <Btn
            variant="destroy"
            disabled={
              !impact.isSuccess || impact.isFetching || removal.isPending
            }
            onClick={() => removal.mutate()}
          >
            {removal.isPending
              ? t("Removing…", "正在移除…")
              : t("Remove account", "移除账号")}
          </Btn>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        <p className="break-all font-medium">{label}</p>
        {impact.isPending ? (
          <p role="status" className="text-muted-foreground">
            {t("Checking connected projects…", "正在检查已连接的项目…")}
          </p>
        ) : impact.isError ? (
          <div role="alert" className="flex flex-wrap items-center gap-2">
            <p className="text-destructive">
              {t(
                "Couldn't check connected projects.",
                "无法检查已连接的项目。",
              )}
            </p>
            <Btn
              variant="quiet"
              size="sm"
              onClick={() => void impact.refetch()}
            >
              {t("Try again", "重试")}
            </Btn>
          </div>
        ) : impact.data.projectCount > 0 ? (
          <p className="font-medium">
            {t(
              `This will also disconnect ${name} from ${impact.data.projectCount} project${impact.data.projectCount === 1 ? "" : "s"}.`,
              `此操作也会断开 ${name} 与 ${impact.data.projectCount} 个项目的连接。`,
            )}
          </p>
        ) : (
          <p className="text-muted-foreground">
            {t("No projects will be affected.", "不会影响任何项目。")}
          </p>
        )}
        {removal.isError ? (
          <p role="alert" className="text-destructive">
            {getStandardErrorMessage(removal.error)}
          </p>
        ) : null}
      </div>
    </GlassDialog>
  );
}
