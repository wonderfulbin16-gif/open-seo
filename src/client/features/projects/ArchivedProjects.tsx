import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Btn,
  ConfirmAction,
  DataGrid,
  type GridColumn,
} from "@/client/components/optic";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { Section } from "@/client/features/settings/optic/layout";
import { useLocale } from "@/client/lib/locale";
import {
  deleteArchivedProject,
  getArchivedProjects,
  restoreProject,
} from "@/serverFunctions/projects";

type Translate = ReturnType<typeof useLocale>["t"];

type ArchivedProject = Awaited<ReturnType<typeof getArchivedProjects>>[number];

function archivedColumns(t: Translate): GridColumn<ArchivedProject>[] {
  return [
    {
      id: "name",
      header: t("Project", "项目"),
      width: "minmax(150px, 380px)",
      cell: (project) => <span className="o-ws-muted">{project.name}</span>,
    },
    {
      id: "domain",
      header: t("Website", "网站"),
      width: "minmax(120px, 1fr)",
      hideBelow: 520,
      cell: (project) =>
        project.domain ? (
          <span className="o-ws-muted">{project.domain}</span>
        ) : (
          <span className="o-ws-faint">{t("No website", "未设置网站")}</span>
        ),
    },
  ];
}

export function ArchivedProjects() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const archivedQuery = useQuery({
    queryKey: ["projects", "archived"],
    queryFn: () => getArchivedProjects(),
  });
  const archived = archivedQuery.data ?? [];

  const restoreMutation = useMutation({
    mutationFn: (projectId: string) =>
      restoreProject({ data: { archivedProjectId: projectId } }),
    onSuccess: async () => {
      // Prefix match invalidates both the active and archived lists.
      await queryClient.invalidateQueries({
        queryKey: projectsQueryOptions().queryKey,
      });
      toast.success(t("Project restored", "项目已恢复"));
    },
  });

  const [deleting, setDeleting] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const deleteMutation = useMutation({
    mutationFn: (projectId: string) =>
      deleteArchivedProject({ data: { archivedProjectId: projectId } }),
    onSuccess: async () => {
      setDeleting(null);
      await queryClient.invalidateQueries({
        queryKey: ["projects", "archived"],
      });
      toast.success(t("Project deleted", "项目已删除"));
    },
  });

  if (archived.length === 0) return null;

  return (
    <Section
      title={t("Archived", "已归档")}
      count={archived.length}
      description={t(
        "Archived projects keep their data and stop scheduled checks.",
        "归档项目会保留数据，并停止定期检查。",
      )}
      flush
      className="o-ws-archived"
    >
      <DataGrid
        label={t("Archived projects", "已归档项目")}
        columns={archivedColumns(t)}
        rows={archived}
        getRowId={(project) => project.id}
        actionsWidth="200px"
        actionsVisible
        rowActions={(project) => (
          <>
            <Btn
              size="sm"
              pending={
                restoreMutation.isPending &&
                restoreMutation.variables === project.id
              }
              disabled={restoreMutation.isPending}
              onClick={() => restoreMutation.mutate(project.id)}
            >
              {t("Restore", "恢复")}
            </Btn>
            <Btn
              size="sm"
              variant="quiet"
              className="o-ws-quiet-danger"
              onClick={() => setDeleting(project)}
            >
              {t("Delete", "删除")}
            </Btn>
          </>
        )}
      />
      {deleting ? (
        <ConfirmAction
          title={t(
            `Delete “${deleting.name}” for good?`,
            `永久删除“${deleting.name}”？`,
          )}
          confirmLabel={t("Delete permanently", "永久删除")}
          pending={deleteMutation.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() => deleteMutation.mutate(deleting.id)}
        >
          {t(
            "This deletes the project and all of its data: audits, rank tracking, saved keywords, reports, AI visibility, and chats. It can't be undone.",
            "此操作会删除项目及其所有数据，包括网站审计、排名跟踪、收藏的关键词、报告、AI 可见度和聊天记录。删除后无法恢复。",
          )}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}
