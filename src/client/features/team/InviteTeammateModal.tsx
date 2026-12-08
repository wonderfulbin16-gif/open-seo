import { useLocale } from "@/client/lib/locale";
import { useMutation } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Btn, GlassDialog } from "@/client/components/optic";
import {
  ProjectAccessPicker,
  projectAccessSchema,
} from "@/client/features/team/ProjectAccessPicker";
import { getErrorCode } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import { isHostedClientAuthMode, usesBetterAuthClient } from "@/lib/auth-mode";
import { sendTeamInvitation } from "@/serverFunctions/organization";
import { copyText } from "@/client/lib/clipboard";

type Translate = ReturnType<typeof useLocale>["t"];

function inviteSchema(emailInvalid: string) {
  return z.object({
    email: z.string().trim().email(emailInvalid),
    projectIds: projectAccessSchema,
  });
}

export function inviteErrorMessage(error: Error, t: Translate) {
  const code = getErrorCode(error);
  if (code === "RATE_LIMITED") {
    return t(
      "Invitation limit reached for today. Try again tomorrow.",
      "今天的邀请次数已达上限，请明天再试。",
    );
  }
  if (code === "UPSTREAM_UNAVAILABLE") {
    return t(
      "The invitation was saved but the email couldn't be sent. Use Resend in a moment to retry.",
      "邀请已保存，但未能发送邮件。请稍后点击「重新发送邀请」。",
    );
  }
  return t("We couldn't send that invitation.", "无法发送邀请。");
}

// Without an email transport (the standalone Docker edition) the server hands
// back the invitation link for the inviter to pass on; with one, it was sent.
export function announceInvitation(
  result: { invitationId: string; inviteUrl?: string },
  sentMessage: string,
  t: Translate,
) {
  if (!result.inviteUrl) {
    toast.success(sentMessage);
    return;
  }
  const inviteUrl = result.inviteUrl;
  void copyText(inviteUrl).then(
    () => toast.success(t("Invitation link copied", "已复制邀请链接")),
    () =>
      toast.success(t("Invitation link", "邀请链接"), {
        description: inviteUrl,
        duration: 20000,
      }),
  );
}

export function InviteTeammateModal({
  onClose,
  onInvited,
}: {
  onClose: () => void;
  onInvited: () => void;
}) {
  const { t } = useLocale();
  // Server function (not authClient.inviteMember): it enforces the daily send
  // limits and fails visibly when the invite email doesn't send.
  const inviteMutation = useMutation({
    mutationFn: (data: { email: string; projectIds: string[] | null }) =>
      sendTeamInvitation({ data }),
    onSuccess: (result) => {
      captureClientEvent("team:invitation_send");
      announceInvitation(result, t("Invitation sent", "已发送邀请"), t);
      onInvited();
      onClose();
    },
    onError: (error: Error) => {
      if (getErrorCode(error) === "CONFLICT") {
        form.setErrorMap({
          onSubmit: {
            fields: {
              email: t("This person is already a member.", "此人已是成员。"),
            },
          },
        });
      } else {
        toast.error(inviteErrorMessage(error, t));
      }
      // An email-send failure still creates the pending row — show it.
      onInvited();
    },
  });

  const sharesLink = usesBetterAuthClient() && !isHostedClientAuthMode();

  const form = useAppForm({
    defaultValues: { email: "", projectIds: null as string[] | null },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: inviteSchema(
        t("Enter a valid email address.", "请输入有效的邮箱地址。"),
      ),
    },
    onSubmit: ({ value }) =>
      inviteMutation.mutateAsync({
        email: value.email.trim(),
        projectIds: value.projectIds,
      }),
  });

  return (
    <GlassDialog
      title={t("Invite a teammate", "邀请成员")}
      description={
        sharesLink
          ? t(
              "You'll get a link to share with them.",
              "你会得到一个可以分享给对方的邀请链接。",
            )
          : undefined
      }
      busy={inviteMutation.isPending}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form>
          <div className="o-ws-fields">
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  label={t("Email", "邮箱")}
                  type="email"
                  placeholder="teammate@company.com"
                  required
                  autoFocus
                />
              )}
            </form.AppField>
            <form.Field name="projectIds">
              {(field) => (
                <ProjectAccessPicker
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              )}
            </form.Field>
          </div>
          <div className="o-dialog-actions">
            <Btn
              variant="quiet"
              onClick={onClose}
              disabled={inviteMutation.isPending}
            >
              {t("Cancel", "取消")}
            </Btn>
            <form.Subscribe
              selector={(state) => [
                state.values.projectIds?.length === 0,
                state.isSubmitting,
              ]}
            >
              {([noProjectsPicked, isSubmitting]) => (
                <Btn
                  type="submit"
                  variant="primary"
                  disabled={noProjectsPicked}
                  pending={isSubmitting}
                >
                  {t("Send invite", "发送邀请")}
                </Btn>
              )}
            </form.Subscribe>
          </div>
        </form.Form>
      </form.AppForm>
    </GlassDialog>
  );
}
