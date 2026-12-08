import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { Btn, btnClass, Spinner } from "@/client/components/optic";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { AuthPageCard, AuthPageShell } from "@/client/features/auth/AuthPage";
import { Note } from "@/client/features/settings/optic/layout";
import { clearLastProjectId } from "@/client/lib/active-project";
import { useLocale } from "@/client/lib/locale";
import { captureClientEvent } from "@/client/lib/posthog";
import { authClient, signOutAndRedirect, useSession } from "@/lib/auth-client";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import { pageHead } from "@/client/lib/pageHead";

export const Route = createFileRoute("/accept-invitation/$id")({
  head: () => pageHead("Accept invitation"),
  beforeLoad: () => {
    if (!usesBetterAuthClient()) {
      throw notFound();
    }
  },
  component: AcceptInvitationPage,
});

function AcceptInvitationPage() {
  const { t } = useLocale();
  const { id } = Route.useParams();
  const { data: session, isPending: isSessionPending } = useSession();

  return (
    <AuthPageShell>
      {isSessionPending ? (
        <Spinner label={t("Loading", "正在加载")} />
      ) : session?.user ? (
        <InvitationCard invitationId={id} userEmail={session.user.email} />
      ) : (
        <SignedOutInvitationCard invitationId={id} />
      )}
    </AuthPageShell>
  );
}

// getInvitation requires a session matching the invited email, so a
// logged-out visitor gets a generic shell — no invitation details are
// exposed pre-auth by design.
function SignedOutInvitationCard({ invitationId }: { invitationId: string }) {
  const { t } = useLocale();
  const redirect = `/accept-invitation/${invitationId}`;

  return (
    <AuthPageCard title={t("You’re invited", "你收到了邀请")}>
      <p className="o-auth-text">
        {t(
          "You’ve been invited to join an organization on OpenSEO. Sign in with the email address that received the invitation, or create an account with it, to accept.",
          "有人邀请你加入 OpenSEO 上的一个组织。请使用收到邀请的邮箱登录或注册，之后即可接受邀请。",
        )}
      </p>
      <div className="flex flex-col gap-2">
        <Link
          to="/sign-up"
          search={{ redirect }}
          className={cn(btnClass("secondary", "lg"), "w-full")}
        >
          {t("Create account", "创建账号")}
        </Link>
        <Link
          to="/sign-in"
          search={{ redirect }}
          className={cn(btnClass("quiet", "lg"), "w-full")}
        >
          {t("Sign in", "登录")}
        </Link>
      </div>
    </AuthPageCard>
  );
}

function InvitationCard({
  invitationId,
  userEmail,
}: {
  invitationId: string;
  userEmail: string;
}) {
  const { t } = useLocale();
  const [pendingAction, setPendingAction] = useState<
    "accept" | "decline" | null
  >(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [declined, setDeclined] = useState(false);

  const invitationQuery = useQuery({
    queryKey: ["invitation", invitationId],
    queryFn: async () => {
      const result = await authClient.organization.getInvitation({
        query: { id: invitationId },
      });
      if (result.error) {
        throw new Error(result.error.message || "Invitation not found");
      }
      return result.data;
    },
    retry: false,
  });

  async function handleAccept() {
    setActionError(null);
    setPendingAction("accept");
    try {
      const accepted = await authClient.organization.acceptInvitation({
        invitationId,
      });
      if (accepted.error) {
        setActionError(
          accepted.error.message ||
            t("We couldn't accept the invitation.", "无法接受邀请。"),
        );
        setPendingAction(null);
        return;
      }

      // Accepting updates the session row but not the session cookie cache;
      // setActive refreshes the cookie so the app opens in the joined org
      // immediately instead of after the cache expires. The invitation is
      // already accepted here, so a failed refresh must not report otherwise.
      await authClient.organization
        .setActive({
          organizationId: accepted.data.invitation.organizationId,
        })
        .catch(() => undefined);
      captureClientEvent("team:invitation_accept");
      // Full navigation: every cached query in this tab, and the remembered
      // project, belong to the old workspace.
      clearLastProjectId();
      window.location.assign("/");
    } catch {
      setActionError(
        t(
          "We couldn't accept the invitation. Please try again.",
          "暂时无法接受邀请，请重试。",
        ),
      );
      setPendingAction(null);
    }
  }

  async function handleDecline() {
    setActionError(null);
    setPendingAction("decline");
    try {
      const result = await authClient.organization.rejectInvitation({
        invitationId,
      });
      if (result.error) {
        setActionError(
          result.error.message ||
            t("We couldn't decline the invitation.", "无法拒绝邀请。"),
        );
        setPendingAction(null);
        return;
      }
      captureClientEvent("team:invitation_decline");
      setDeclined(true);
    } catch {
      setActionError(
        t(
          "We couldn't decline the invitation. Please try again.",
          "暂时无法拒绝邀请，请重试。",
        ),
      );
      setPendingAction(null);
    }
  }

  if (invitationQuery.isPending) {
    return (
      <AuthPageCard title={t("Checking invitation...", "正在检查邀请…")}>
        <div className="flex justify-center py-4">
          <Spinner label={t("Loading", "正在加载")} />
        </div>
      </AuthPageCard>
    );
  }

  if (invitationQuery.isError) {
    return (
      <AuthPageCard title={t("Invitation unavailable", "邀请不可用")}>
        <p className="o-auth-text">
          {t(
            "This invitation may have expired, been canceled, or belong to a different email address. You’re signed in as ",
            "邀请可能已过期、已取消，或发送给了其他邮箱。你当前登录的邮箱是 ",
          )}
          <b data-ph-mask>{userEmail}</b>
          {t(".", "。")}
        </p>
        <p className="o-auth-text">
          {t(
            "If the invitation was sent to another address, sign out and sign back in with that email. Otherwise ask your teammate to send a new invite.",
            "如果邀请发到了其他邮箱，请退出后使用该邮箱重新登录。也可以请队友重新发送邀请。",
          )}
        </p>
        <div className="flex flex-col gap-2">
          <Btn
            size="lg"
            className="w-full"
            onClick={() => {
              // Signs out, then lands on sign-in with a redirect back to this
              // invitation (staying signed in would bounce straight back here).
              signOutAndRedirect();
            }}
          >
            {t("Use a different account", "使用其他账号")}
          </Btn>
          <Link to="/" className={cn(btnClass("quiet", "lg"), "w-full")}>
            {t("Go to dashboard", "返回工作台")}
          </Link>
        </div>
      </AuthPageCard>
    );
  }

  if (declined) {
    return (
      <AuthPageCard title={t("Invitation declined", "已拒绝邀请")}>
        <p className="o-auth-text">
          {t("You declined the invitation to join ", "你已拒绝加入 ")}
          <b>{invitationQuery.data.organizationName}</b>
          {t(".", " 的邀请。")}
        </p>
        <Link to="/" className={cn(btnClass("quiet", "lg"), "w-full")}>
          {t("Go to dashboard", "返回工作台")}
        </Link>
      </AuthPageCard>
    );
  }

  return (
    <AuthPageCard title={t("Join organization", "加入组织")}>
      <p className="o-auth-text">
        <b data-ph-mask>{invitationQuery.data.inviterEmail}</b>
        {t(" invited you to join ", " 邀请你加入 OpenSEO 上的组织 ")}
        <b>{invitationQuery.data.organizationName}</b>
        {t(" on OpenSEO.", "。")}
      </p>
      {actionError ? <Note tone="bad">{actionError}</Note> : null}
      <div className="flex flex-col gap-2">
        <Btn
          size="lg"
          className="w-full"
          pending={pendingAction === "accept"}
          disabled={pendingAction !== null}
          onClick={() => void handleAccept()}
        >
          {pendingAction === "accept"
            ? t("Joining...", "正在加入…")
            : t("Accept invitation", "接受邀请")}
        </Btn>
        <Btn
          variant="quiet"
          size="lg"
          className="w-full"
          pending={pendingAction === "decline"}
          disabled={pendingAction !== null}
          onClick={() => void handleDecline()}
        >
          {pendingAction === "decline"
            ? t("Declining...", "正在拒绝…")
            : t("Decline", "拒绝")}
        </Btn>
      </div>
    </AuthPageCard>
  );
}
