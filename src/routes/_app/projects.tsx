import * as React from "react";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  FolderOpenIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  MagnifyingGlassMinusIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  Btn,
  DataGrid,
  type GridColumn,
  SectionMessage,
} from "@/client/components/optic";
import { useLocale } from "@/client/lib/locale";
import { getLastProjectId } from "@/client/lib/active-project";
import { ArchivedProjects } from "@/client/features/projects/ArchivedProjects";
import { CreateProjectModal } from "@/client/features/projects/CreateProjectModal";
import { DomainIcon } from "@/client/features/projects/optic/DomainIcon";
import type { ProjectSummary } from "@/client/features/projects/types";
import {
  GhostRows,
  LoadError,
  Section,
  WorkspacePage,
} from "@/client/features/settings/optic/layout";
import { useOrgPermission } from "@/client/features/team/organizationQueries";
import {
  getLanguageOptions,
  LOCATION_OPTIONS,
} from "@/shared/keyword-locations";
import { pageHead } from "@/client/lib/pageHead";

export const Route = createFileRoute("/_app/projects")({
  head: () => pageHead("Projects"),
  component: ProjectsPage,
});

// Past this many projects, the list gets a filter.
const FILTER_THRESHOLD = 8;

type Translate = ReturnType<typeof useLocale>["t"];

function marketLabel(
  project: Pick<ProjectSummary, "locationCode" | "languageCode">,
  unknownMarket: string,
) {
  const country =
    LOCATION_OPTIONS.find((option) => option.code === project.locationCode)
      ?.label ?? unknownMarket;
  const language = getLanguageOptions(project.locationCode).find(
    (option) => option.code === project.languageCode,
  )?.label;
  return language ? `${country} · ${language}` : country;
}

function ProjectsPage() {
  const { t } = useLocale();
  const [creating, setCreating] = React.useState(false);
  // Read after mount to keep SSR/first render stable.
  const [currentProjectId, setCurrentProjectId] = React.useState<string | null>(
    null,
  );
  React.useEffect(() => {
    setCurrentProjectId(getLastProjectId());
  }, []);
  const projectsQuery = useQuery(projectsQueryOptions());
  const canCreateProject = useOrgPermission({ project: ["create"] });

  return (
    <WorkspacePage
      wide
      title={t("Projects", "项目")}
      description={t(
        "Each project has its own Search Console, rank tracking, and audits.",
        "每个项目都有独立的 Search Console 数据、排名跟踪和网站审计。",
      )}
      actions={
        canCreateProject ? (
          <Btn
            variant="primary"
            icon={<PlusIcon aria-hidden />}
            onClick={() => setCreating(true)}
          >
            {t("New project", "新建项目")}
          </Btn>
        ) : null
      }
    >
      <ActiveProjects
        query={projectsQuery}
        currentProjectId={currentProjectId}
      />
      <ArchivedProjects />
      {creating ? (
        <CreateProjectModal onClose={() => setCreating(false)} />
      ) : null}
    </WorkspacePage>
  );
}

function activeColumns(
  t: Translate,
): GridColumn<ProjectSummary & { current: boolean }>[] {
  return [
    {
      id: "name",
      header: t("Project", "项目"),
      // The name column stops growing, so wide screens keep the site close.
      width: "minmax(150px, 380px)",
      cell: (project) => (
        <span className="o-ws-proj">
          <Link
            to="/p/$projectId/settings"
            params={{ projectId: project.id }}
            className="o-ws-proj-link"
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
          >
            {project.name}
          </Link>
          {project.current ? (
            <span className="o-ws-tag o-ws-tag-accent">
              {t("Current", "当前")}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "domain",
      header: t("Website", "网站"),
      width: "minmax(120px, 1fr)",
      cell: (project) =>
        project.domain ? (
          <span className="o-ws-domain">
            <DomainIcon domain={project.domain} name={project.name} />
            <span>{project.domain}</span>
          </span>
        ) : (
          <span className="o-ws-faint">{t("No website", "未设置网站")}</span>
        ),
    },
    {
      id: "market",
      header: t("Market", "市场"),
      width: "minmax(180px, 0.8fr)",
      hideBelow: 640,
      cell: (project) => (
        <span className="o-ws-muted">
          {marketLabel(project, t("Unknown market", "未知市场"))}
        </span>
      ),
    },
  ];
}

function ActiveProjects({
  query,
  currentProjectId,
}: {
  query: UseQueryResult<ProjectSummary[]>;
  currentProjectId: string | null;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [filter, setFilter] = React.useState("");
  const filterRef = React.useRef<HTMLInputElement>(null);
  const projects = query.data ?? [];
  const needle = filter.trim().toLowerCase();
  const rows = projects
    .filter((project) =>
      [project.name, project.domain ?? ""].some((text) =>
        text.toLowerCase().includes(needle),
      ),
    )
    .map((project) => ({
      ...project,
      current: project.id === currentProjectId,
    }));
  const showFilter = projects.length > FILTER_THRESHOLD;
  // One market for every project says nothing per row.
  const allColumns = activeColumns(t);
  const columns =
    new Set(projects.map((project) => marketLabel(project, "Unknown market")))
      .size > 1
      ? allColumns
      : allColumns.filter((column) => column.id !== "market");

  return (
    <Section
      title={t("Active", "进行中")}
      count={query.data ? projects.length : undefined}
      flush
      className="o-ws-projects"
      actions={
        showFilter ? (
          <label className="o-field o-ws-filter">
            <MagnifyingGlassIcon aria-hidden />
            <input
              ref={filterRef}
              type="search"
              aria-label={t("Filter projects", "筛选项目")}
              placeholder={t("Filter by name or website", "按名称或网站筛选")}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setFilter("");
              }}
            />
            {filter ? (
              <button
                type="button"
                className="o-ws-clear"
                aria-label={t("Clear filter", "清除筛选条件")}
                onClick={() => {
                  setFilter("");
                  filterRef.current?.focus();
                }}
              >
                <XIcon aria-hidden />
              </button>
            ) : null}
          </label>
        ) : null
      }
    >
      {query.isPending ? (
        <GhostRows rows={6} label={t("Loading projects", "正在加载项目")} />
      ) : query.data === undefined ? (
        <LoadError
          error={query.error}
          fallback={t("We couldn't load your projects.", "无法加载项目。")}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <>
          {query.isError ? (
            <LoadError
              error={query.error}
              fallback={t(
                "We couldn't refresh your projects.",
                "无法刷新项目。",
              )}
              onRetry={() => void query.refetch()}
              retrying={query.isFetching}
            />
          ) : null}
          {rows.length === 0 ? (
            needle ? (
              <SectionMessage
                compact
                icon={MagnifyingGlassMinusIcon}
                title={t(
                  `No projects match “${filter.trim()}”`,
                  `没有与“${filter.trim()}”匹配的项目`,
                )}
                actions={
                  <Btn size="sm" onClick={() => setFilter("")}>
                    {t("Clear filter", "清除筛选条件")}
                  </Btn>
                }
              />
            ) : (
              <SectionMessage
                compact
                icon={FolderOpenIcon}
                title={t("No active projects", "暂无进行中的项目")}
              >
                {t(
                  "Create one to start tracking a site.",
                  "新建项目后，即可开始跟踪网站。",
                )}
              </SectionMessage>
            )
          ) : (
            <DataGrid
              label={t("Projects", "项目")}
              columns={columns}
              rows={rows}
              getRowId={(project) => project.id}
              currentRowId={currentProjectId}
              onRowOpen={(project) =>
                void navigate({
                  to: "/p/$projectId/settings",
                  params: { projectId: project.id },
                })
              }
            />
          )}
        </>
      )}
    </Section>
  );
}
