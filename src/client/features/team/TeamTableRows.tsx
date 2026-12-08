import { useLocale } from "@/client/lib/locale";
import {
  CrownIcon,
  FolderLockIcon,
  DotsThreeIcon,
  PaperPlaneRightIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { GridColumn } from "@/client/components/optic";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";
import { hasOrgPermission } from "@/lib/org-permissions";

type Translate = ReturnType<typeof useLocale>["t"];

const ROLE_LABELS: Record<string, [string, string]> = {
  owner: ["Owner", "所有者"],
  admin: ["Admin", "管理员"],
  member: ["Member", "成员"],
};

function formatRole(role: string, t: Translate) {
  return role
    .split(",")
    .map((name) => {
      const labels = ROLE_LABELS[name.trim()];
      return labels ? t(...labels) : name.trim();
    })
    .join(t(", ", "、"));
}

// projectIds: the projects a Member was picked for; null opens every project.
export type Member = {
  id: string;
  userId: string;
  role: string;
  projectIds: string[] | null;
  user: { name?: string | null; email: string };
};

export type Invitation = {
  id: string;
  email: string;
  role?: string | null;
  projectIds: string[] | null;
  expiresAt: Date | string;
};

/** One row of the team list: a member, or an invitation still pending. */
export type TeamRow =
  | { kind: "member"; id: string; member: Member; isSelf: boolean }
  | { kind: "invitation"; id: string; invitation: Invitation };

// Past this many, the rest of a member's projects are counted, not named.
const NAMED_PROJECTS = 3;

/** The projects a Member was picked for, under their name. */
function pickedProjects(
  projectIds: string[] | null,
  projectNames: Map<string, string>,
  t: Translate,
) {
  if (!projectIds) return null;
  const names = projectIds.flatMap((id) => {
    const name = projectNames.get(id);
    return name ? [name] : [];
  });
  const hidden = names.length - NAMED_PROJECTS;
  return names.length === 0
    ? t("No projects", "暂无项目")
    : names.slice(0, NAMED_PROJECTS).join(t(", ", "、")) +
        (hidden > 0 ? t(` +${hidden} more`, `，另有 ${hidden} 个`) : "");
}

function Person({
  initial,
  name,
  detail,
  projects,
  pending = false,
}: {
  initial: string;
  name: ReactNode;
  detail?: string;
  projects: string | null;
  pending?: boolean;
}) {
  return (
    <span className="o-ws-person">
      <span className="o-ws-avatar" data-pending={pending ? "" : undefined}>
        {initial.toUpperCase()}
      </span>
      <span className="o-ws-person-text">
        <span className="o-ws-person-name" data-ph-mask>
          {name}
        </span>
        {detail ? (
          <span className="o-ws-person-detail" data-ph-mask>
            {detail}
          </span>
        ) : null}
        {projects ? (
          <span className="o-ws-person-detail">{projects}</span>
        ) : null}
      </span>
    </span>
  );
}

export function teamColumns(
  projectNames: Map<string, string>,
  t: Translate,
  dateLocale: string | undefined,
): GridColumn<TeamRow>[] {
  return [
    {
      id: "member",
      header: t("Member", "成员"),
      width: "minmax(240px, 1fr)",
      cell: (row) => {
        if (row.kind === "invitation") {
          const { invitation } = row;
          return (
            <Person
              pending
              initial={invitation.email.charAt(0)}
              name={invitation.email}
              projects={pickedProjects(invitation.projectIds, projectNames, t)}
            />
          );
        }
        const { member, isSelf } = row;
        return (
          <Person
            initial={(member.user.name || member.user.email).charAt(0)}
            name={
              <>
                {member.user.name || member.user.email}
                {isSelf ? (
                  <span className="o-ws-faint">{t(" (you)", "（你）")}</span>
                ) : null}
              </>
            }
            detail={member.user.name ? member.user.email : undefined}
            projects={pickedProjects(member.projectIds, projectNames, t)}
          />
        );
      },
    },
    {
      id: "role",
      header: t("Role", "角色"),
      width: "120px",
      cell: (row) => (
        <span className="o-ws-tag">
          {formatRole(
            row.kind === "member"
              ? row.member.role
              : (row.invitation.role ?? "member"),
            t,
          )}
        </span>
      ),
    },
    {
      id: "status",
      header: t("Status", "状态"),
      width: "minmax(150px, 200px)",
      hideBelow: 560,
      cell: (row) =>
        row.kind === "member" ? (
          <span className="o-ws-status" data-tone="ok">
            {t("Active", "已加入")}
          </span>
        ) : (
          <span className="o-ws-status" data-tone="warn">
            {t("Invited · expires ", "已邀请 · 到期时间 ")}
            {new Date(row.invitation.expiresAt).toLocaleDateString(dateLocale)}
          </span>
        ),
    },
  ];
}

/** The "…" menu at the end of a team row. */
function RowMenu({ label, children }: { label: string; children: ReactNode }) {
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
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MemberMenu({
  member,
  isSelf,
  canManageTeam,
  isOwner,
  isRemoving,
  onRemove,
  onEditAccess,
  onTransferOwnership,
}: {
  member: Member;
  isSelf: boolean;
  canManageTeam: boolean;
  isOwner: boolean;
  isRemoving: boolean;
  /** Opens the removal confirmation. */
  onRemove: () => void;
  onEditAccess: () => void;
  onTransferOwnership: () => void;
}) {
  const { t } = useLocale();
  const memberIsOwner = hasOrgPermission(member.role, {
    billing: ["manage"],
  });
  // Owners are protected server-side (only an owner can touch an owner; the
  // last owner can't be removed) — don't render controls that would just 403.
  const canRemove = canManageTeam && !isSelf && (!memberIsOwner || isOwner);
  // Owners can always remove, so these only ever add to the remove menu.
  const canTransferOwnership = isOwner && !isSelf && !memberIsOwner;
  const canEditAccess = canManageTeam && !isSelf && !memberIsOwner;
  if (!canRemove) return null;

  return (
    <RowMenu
      label={t(
        `Actions for ${member.user.email}`,
        `${member.user.email} 的操作`,
      )}
    >
      {canEditAccess ? (
        <DropdownMenuItem onClick={onEditAccess}>
          <FolderLockIcon />
          {t("Edit access", "编辑权限")}
        </DropdownMenuItem>
      ) : null}
      {canTransferOwnership ? (
        <DropdownMenuItem onClick={onTransferOwnership}>
          <CrownIcon />
          {t("Transfer ownership", "转让所有权")}
        </DropdownMenuItem>
      ) : null}
      <DropdownMenuItem
        variant="destructive"
        disabled={isRemoving}
        onClick={onRemove}
      >
        <TrashIcon />
        {t("Remove member", "移除成员")}
      </DropdownMenuItem>
    </RowMenu>
  );
}

export function InvitationMenu({
  invitation,
  isResending,
  isCanceling,
  onResend,
  onCancel,
}: {
  invitation: Invitation;
  isResending: boolean;
  isCanceling: boolean;
  onResend: () => void;
  /** Opens the cancel confirmation. */
  onCancel: () => void;
}) {
  const { t } = useLocale();
  return (
    <RowMenu
      label={t(
        `Actions for the invitation to ${invitation.email}`,
        `${invitation.email} 的邀请操作`,
      )}
    >
      <DropdownMenuItem disabled={isResending} onClick={onResend}>
        <PaperPlaneRightIcon />
        {t("Resend invitation", "重新发送邀请")}
      </DropdownMenuItem>
      <DropdownMenuItem
        variant="destructive"
        disabled={isCanceling}
        onClick={onCancel}
      >
        <TrashIcon />
        {t("Cancel invitation", "取消邀请")}
      </DropdownMenuItem>
    </RowMenu>
  );
}
