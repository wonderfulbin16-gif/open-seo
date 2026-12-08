import { useLocale } from "@/client/lib/locale";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmAction } from "@/client/components/optic";
import { getErrorCode } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import { transferOwnership } from "@/serverFunctions/organization";

// NOT_FOUND: the member left. FORBIDDEN: the caller is no longer the owner
// (another tab). CONFLICT: a row changed mid-transfer.
function isTeamChangedError(error: Error) {
  const code = getErrorCode(error);
  return code === "CONFLICT" || code === "NOT_FOUND" || code === "FORBIDDEN";
}

export function TransferOwnershipModal({
  member,
  onClose,
  onTransferred,
}: {
  member: { id: string; user: { name?: string | null; email: string } };
  onClose: () => void;
  onTransferred: () => void;
}) {
  const { t } = useLocale();
  const displayName = member.user.name || member.user.email;

  const transferMutation = useMutation({
    mutationFn: () => transferOwnership({ data: { memberId: member.id } }),
    onSuccess: () => {
      captureClientEvent("team:ownership_transfer");
      toast.success(
        t(`${displayName} is now the owner`, `${displayName} 已成为所有者`),
      );
      onTransferred();
      onClose();
    },
    onError: (error: Error) => {
      const teamChanged = isTeamChangedError(error);
      toast.error(
        teamChanged
          ? t(
              "Your team changed while this was open. Ownership didn't change.",
              "团队成员信息已更新。请确认成员名单后再尝试转让所有权。",
            )
          : t(
              "We couldn't transfer ownership. Ownership didn't change.",
              "无法转让所有权。",
            ),
      );
      // Refresh either way so the list and the caller's role are current.
      onTransferred();
      // The confirmation is stale once the team changed: close it so the
      // refreshed list shows who is still there. Other errors keep it open
      // for a retry.
      if (teamChanged) onClose();
    },
  });

  return (
    <ConfirmAction
      tone="default"
      title={t("Transfer ownership?", "转让所有权？")}
      confirmLabel={t("Transfer ownership", "转让所有权")}
      pending={transferMutation.isPending}
      onClose={onClose}
      onConfirm={() => transferMutation.mutate()}
    >
      <p>
        <b data-ph-mask>{displayName}</b>
        {t(
          " becomes the owner of this organization and manages its billing. You become an Admin and keep full access to each project.",
          "将成为组织所有者并管理账单。你将成为管理员，仍有权访问所有项目。",
        )}
      </p>
      <p>
        {t(
          "Projects, data, and the subscription stay with the organization. Only the new owner can transfer ownership again.",
          "项目、数据和订阅仍归组织所有。此后只有新所有者可以再次转让所有权。",
        )}
      </p>
    </ConfirmAction>
  );
}
