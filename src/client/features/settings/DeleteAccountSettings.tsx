import { useLocale } from "@/client/lib/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { signOutAndRedirect, useSession } from "@/lib/auth-client";
import {
  getAccountDeletionStatus,
  requestAccountDeletion,
} from "@/serverFunctions/account-deletion";
import { formatDeletionDate } from "@/shared/account-deletion";
import { Btn, ConfirmAction, GlassDialog } from "@/client/components/optic";
import { Note, Row, Section } from "./optic/layout";

type Status = Awaited<ReturnType<typeof getAccountDeletionStatus>>;
type Translate = ReturnType<typeof useLocale>["t"];

function blockerText(blocker: Status["blockers"][number], t: Translate) {
  const others =
    blocker.otherMemberCount === 1
      ? "1 other member"
      : `${blocker.otherMemberCount} other members`;
  return t(
    `You own “${blocker.organizationName}”, which has ${others}. Deleting your account would leave them without an owner. Remove them in Organization settings, or email support@openseo.so to hand the workspace to one of them.`,
    `你是“${blocker.organizationName}”的所有者，该工作区还有 ${blocker.otherMemberCount} 位成员。删除你的账号后，工作区将没有所有者。请在组织设置中移除成员，或发送邮件至 support@openseo.so，将工作区转交给其中一位成员。`,
  );
}

function billingText(charge: Status["billingToStop"][number], t: Translate) {
  const stops = [
    charge.renewingPlan ? t("cancel its paid plan", "取消付费套餐") : null,
    charge.autoReload ? t("turn off auto-reload", "关闭自动充值") : null,
  ]
    .filter(Boolean)
    .join(t(" and ", "并"));
  return t(
    `“${charge.organizationName}”: we'll ${stops}.`,
    `“${charge.organizationName}”：将${stops}。`,
  );
}

function deletionErrorMessage(error: unknown, t: Translate) {
  switch (getErrorCode(error)) {
    case "FORBIDDEN":
      return t(
        "For your security, sign out and sign back in, then try again.",
        "为保护账号安全，请退出并重新登录后重试。",
      );
    case "VALIDATION_ERROR":
      return t(
        "Your account can't be deleted yet. Click Delete account again to see why.",
        "目前无法删除账号。请再次点击「删除账号」查看原因。",
      );
    case "CONFLICT":
      return t(
        "Your account is already scheduled for deletion.",
        "你的账号已计划删除。",
      );
    default:
      return getStandardErrorMessage(error);
  }
}

export function DeleteAccountSettings() {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const statusQuery = useQuery({
    queryKey: ["accountDeletionStatus"],
    queryFn: () => getAccountDeletionStatus(),
    // The fresh sign-in window runs out while the page sits open.
    staleTime: 0,
  });
  const status = statusQuery.data;

  return (
    <Section title={t("Delete account", "删除账号")}>
      <Row
        label={t("Delete your account", "删除账号")}
        description={t(
          `Permanently delete your account, and every workspace where you are the only member, with all its projects and data. You are signed out right away and the deletion happens ${status ? `${status.deletionDelayDays} days` : "two weeks"} later.`,
          `永久删除你的账号，以及只有你一位成员的所有工作区和其中的项目与数据。你会立即退出登录，${status ? `${status.deletionDelayDays} 天` : "两周"}后完成删除。`,
        )}
      >
        <Btn
          variant="danger"
          size="sm"
          disabled={!status}
          onClick={() => setOpen(true)}
        >
          {t("Delete account", "删除账号")}
        </Btn>
      </Row>

      {open && status ? (
        status.blockers.length > 0 ? (
          <BlockedDialog status={status} onClose={() => setOpen(false)} />
        ) : !status.signedInRecently ? (
          <ConfirmAction
            tone="default"
            title={t("Sign in again to continue", "请重新登录后继续")}
            confirmLabel={t("Sign out", "退出登录")}
            onClose={() => setOpen(false)}
            onConfirm={() => signOutAndRedirect()}
          >
            {t(
              "For your security, sign out and sign back in before deleting your account.",
              "为保护账号安全，请先退出并重新登录，再删除账号。",
            )}
          </ConfirmAction>
        ) : (
          <DeleteAccountDialog status={status} onClose={() => setOpen(false)} />
        )
      ) : null}
    </Section>
  );
}

function BlockedDialog({
  status,
  onClose,
}: {
  status: Status;
  onClose: () => void;
}) {
  const { t } = useLocale();
  return (
    <GlassDialog
      title={t("You can't delete your account yet", "目前无法删除账号")}
      onClose={onClose}
      description={
        <ul>
          {status.blockers.map((blocker) => (
            <li key={blocker.organizationName}>{blockerText(blocker, t)}</li>
          ))}
        </ul>
      }
    >
      <div className="o-dialog-actions">
        <Btn onClick={onClose}>{t("Close", "关闭")}</Btn>
      </div>
    </GlassDialog>
  );
}

function DeleteAccountDialog({
  status,
  onClose,
}: {
  status: Status;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const email = session?.user.email ?? "";

  const mutation = useMutation({
    mutationFn: (confirmEmail: string) =>
      requestAccountDeletion({ data: { confirmEmail } }),
    onSuccess: ({ deleteAfter }) => {
      toast.success(
        t(
          `Your account will be deleted on ${formatDeletionDate(deleteAfter)}.`,
          `你的账号将于 ${formatDeletionDate(deleteAfter)} 删除。`,
        ),
      );
      signOutAndRedirect();
    },
    onError: (error) => {
      toast.error(deletionErrorMessage(error, t));
      // A blocker or an expired sign-in found by the server: reopening the
      // dialog shows the explanation.
      void queryClient.invalidateQueries({
        queryKey: ["accountDeletionStatus"],
      });
      onClose();
    },
  });

  return (
    <ConfirmAction
      title={t("Delete your account?", "删除你的账号？")}
      confirmLabel={t("Delete account", "删除账号")}
      pending={mutation.isPending}
      typeToConfirm={email}
      typeLabel={t("Type your email to confirm", "输入邮箱地址以确认")}
      onClose={onClose}
      onConfirm={(typed) => mutation.mutate(typed)}
      extra={
        status.billingToStop.length > 0 ? (
          <Note tone="warn">
            <p>
              <b>
                {t(
                  "Deleting your account stops billing.",
                  "删除账号后将停止计费。",
                )}
              </b>
            </p>
            <ul className="o-ws-bullets">
              {status.billingToStop.map((charge) => (
                <li key={charge.organizationName}>{billingText(charge, t)}</li>
              ))}
            </ul>
            <p>
              {t(
                "A canceled plan doesn't renew, and you keep its credits until the deletion date.",
                "取消后的套餐将停止续订。剩余积分可用至账号删除日。",
              )}
            </p>
          </Note>
        ) : null
      }
    >
      {t(
        "You'll be signed out now, and any paid plan and auto-reload on the workspaces deleted with your account are canceled. This can't be undone after the deletion date.",
        "你将立即退出登录，与此账号一并删除的工作区将取消付费套餐和自动充值。过了删除日期后将无法撤销。",
      )}
    </ConfirmAction>
  );
}
