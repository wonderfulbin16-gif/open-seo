import { useId, useState } from "react";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderDashedIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { z } from "zod";
import { revalidateLogic } from "@tanstack/react-form";
import { Btn, ConfirmAction, SectionMessage } from "@/client/components/optic";
import { LanguageSwitcher } from "@/client/components/LanguageSwitcher";
import { useAppForm } from "@/client/components/form/useAppForm";
import {
  aiTrackerQueryOptions,
  aiVisibilityKey,
} from "@/client/features/ai-visibility/shared";
import { ProjectMarketFields } from "@/client/features/projects/ProjectMarketFields";
import {
  GhostRows,
  LoadError,
  Row,
  Section,
} from "@/client/features/settings/optic/layout";
import {
  clearLastProjectId,
  getLastProjectId,
} from "@/client/lib/active-project";
import { useLocale } from "@/client/lib/locale";
import { getFieldError } from "@/client/lib/forms";
import { toastInitialAudit } from "@/client/features/projects/initialAuditToast";
import { archiveProject, updateProject } from "@/serverFunctions/projects";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { isDefaultProjectName } from "@/shared/ai-visibility";
import type { ProjectSummary } from "./types";

export function ProjectGeneralSettings({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const projectsQuery = useQuery(projectsQueryOptions());
  const projects = projectsQuery.data;

  if (projectsQuery.isPending) {
    return (
      <Section title={t("General", "常规")}>
        <GhostRows rows={3} label={t("Loading the project", "正在加载项目")} />
      </Section>
    );
  }
  if (!projects) {
    return (
      <Section title={t("General", "常规")}>
        <LoadError
          error={projectsQuery.error}
          fallback={t("Failed to load the project.", "无法加载项目。")}
          onRetry={() => void projectsQuery.refetch()}
          retrying={projectsQuery.isFetching}
        />
      </Section>
    );
  }
  const project = projects.find((entry) => entry.id === projectId);
  if (!project) {
    return (
      <Section title={t("General", "常规")}>
        <SectionMessage
          icon={FolderDashedIcon}
          title={t("This project was not found", "找不到此项目")}
        >
          {t(
            "It may have been archived or deleted. Pick another one on the Projects page.",
            "此项目可能已被归档或删除。请在项目页选择其他项目。",
          )}
        </SectionMessage>
      </Section>
    );
  }
  return (
    <>
      {projectsQuery.isError ? (
        <LoadError
          error={projectsQuery.error}
          fallback={t("Failed to refresh the project.", "无法刷新项目。")}
          onRetry={() => void projectsQuery.refetch()}
          retrying={projectsQuery.isFetching}
        />
      ) : null}
      {/* key resets the form's local state when switching between projects */}
      <GeneralSection key={project.id} project={project} />
      <Section title={t("Preferences", "偏好设置")}>
        <Row
          label={t("Interface language", "界面语言")}
          description={t(
            "Change the OpenSEO interface language in this browser.",
            "切换当前浏览器中的 OpenSEO 界面语言。",
          )}
        >
          <LanguageSwitcher label={t("Interface language", "界面语言")} />
        </Row>
      </Section>
      <ArchiveSection project={project} canArchive={projects.length > 1} />
    </>
  );
}

function projectSettingsSchema(nameRequired: string) {
  return z.object({
    name: z.string().trim().min(1, nameRequired),
    domain: z.string(),
    market: z.object({ locationCode: z.number(), languageCode: z.string() }),
  });
}

function GeneralSection({ project }: { project: ProjectSummary }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const nameId = useId();
  const domainId = useId();
  const [keepBrand, setKeepBrand] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (values: z.infer<ReturnType<typeof projectSettingsSchema>>) =>
      updateProject({
        data: {
          projectId: project.id,
          name: values.name.trim(),
          // Keep tracking saves the old name as the brand, with the rename.
          brandName:
            keepBrand && values.name.trim() !== project.name
              ? project.name
              : undefined,
          domain: values.domain.trim() || undefined,
          ...values.market,
        },
      }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({
        queryKey: projectsQueryOptions().queryKey,
      });
      await queryClient.invalidateQueries({
        queryKey: ["dashboardActivation", project.id],
      });
      await queryClient.invalidateQueries({
        queryKey: ["dashboardOverview", project.id],
      });
      await queryClient.invalidateQueries({
        queryKey: aiVisibilityKey(project.id),
      });
      setKeepBrand(false);
      toast.success(t("Project updated", "项目已更新"));
      toastInitialAudit(saved.initialAudit, t);
    },
  });

  const form = useAppForm({
    defaultValues: {
      name: project.name,
      domain: project.domain ?? "",
      market: {
        locationCode: project.locationCode,
        languageCode: project.languageCode,
      },
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: projectSettingsSchema(
        t("Enter a project name.", "请输入项目名称。"),
      ),
    },
    onSubmit: async ({ value, formApi }) => {
      await updateMutation.mutateAsync(value);
      // The saved values are the new baseline, so Save disables again. An edit
      // made while the save ran replaces the values object, and then the form
      // keeps that edit and Save stays on.
      if (formApi.state.values === value) formApi.reset(value);
    },
  });

  return (
    <form.AppForm>
      <form.Form>
        <Section
          title={t("General", "常规")}
          footer={
            <>
              <form.Subscribe selector={(state) => state.values.name}>
                {(name) => (
                  <BrandChangeNote
                    project={project}
                    name={name}
                    keeping={keepBrand}
                    onKeep={() => setKeepBrand(true)}
                  />
                )}
              </form.Subscribe>
              <form.Subscribe
                selector={(state) => [state.isDefaultValue, state.isSubmitting]}
              >
                {([isDefaultValue, isSubmitting]) => (
                  <Btn
                    type="submit"
                    variant="primary"
                    disabled={isDefaultValue}
                    pending={isSubmitting}
                  >
                    {t("Save changes", "保存更改")}
                  </Btn>
                )}
              </form.Subscribe>
            </>
          }
        >
          <form.Field name="name">
            {(field) => {
              const error = getFieldError(field.state.meta.errors);
              return (
                <Row
                  field
                  label={t("Name", "名称")}
                  htmlFor={nameId}
                  error={error}
                  hintId={`${nameId}-hint`}
                >
                  <input
                    id={nameId}
                    className="o-input"
                    name={field.name}
                    value={field.state.value}
                    onChange={(event) => field.handleChange(event.target.value)}
                    onBlur={field.handleBlur}
                    maxLength={120}
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${nameId}-hint` : undefined}
                  />
                </Row>
              );
            }}
          </form.Field>

          <form.Field name="domain">
            {(field) => (
              <Row
                field
                label={
                  <>
                    {t("Website", "网站")}
                    <span className="o-ws-opt">{t("optional", "选填")}</span>
                  </>
                }
                htmlFor={domainId}
                description={
                  isEveryAppClientAuthMode()
                    ? t(
                        "Adding your website starts a 50-page site audit.",
                        "添加网站后会开始进行 50 页的网站审计。",
                      )
                    : t(
                        "Adding your website starts a 50-page scan with JavaScript rendering. Rendering uses your credits.",
                        "添加网站后会开始扫描 50 个页面并启用 JavaScript 渲染。渲染会消耗额度。",
                      )
                }
              >
                <input
                  id={domainId}
                  className="o-input"
                  name={field.name}
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  placeholder="example.com"
                  maxLength={255}
                />
              </Row>
            )}
          </form.Field>

          <form.Field name="market">
            {(field) => (
              <Row
                field
                labeled
                label={t("Market", "市场")}
                description={t(
                  "Keyword, SERP, and domain data uses this country and language unless a call asks for a different one.",
                  "关键词、搜索结果和域名数据默认使用此国家或地区和语言，除非查询时另行指定。",
                )}
              >
                <ProjectMarketFields
                  value={field.state.value}
                  onChange={field.handleChange}
                />
              </Row>
            )}
          </form.Field>
        </Section>
      </form.Form>
    </form.AppForm>
  );
}

/**
 * With no brand name saved, Prompt Tracking follows the project name. This says
 * so before a rename saves, for projects it would affect.
 */
function BrandChangeNote({
  project,
  name,
  keeping,
  onKeep,
}: {
  project: ProjectSummary;
  name: string;
  keeping: boolean;
  onKeep: () => void;
}) {
  const { t } = useLocale();
  const renamed = name.trim();
  const changing =
    !project.brandName &&
    !!renamed &&
    renamed !== project.name &&
    !isDefaultProjectName(project.name) &&
    !isDefaultProjectName(renamed);
  const tracker = useQuery({
    ...aiTrackerQueryOptions(project.id),
    enabled: changing,
  });
  if (!changing || !tracker.data?.configured) return null;
  if (keeping)
    return (
      <p className="o-ws-foot-note">
        {t(
          `We’ll keep tracking “${project.name}” in AI search.`,
          `我们会继续跟踪“${project.name}”在 AI 搜索中的表现。`,
        )}
      </p>
    );
  return (
    <p className="o-ws-foot-note">
      {t(
        `We’ll start checking for “${renamed}” in AI search.`,
        `我们会开始跟踪“${renamed}”在 AI 搜索中的表现。`,
      )}{" "}
      <button
        type="button"
        className="o-ws-link o-ws-text-btn"
        onClick={onKeep}
      >
        {t(`Keep tracking “${project.name}”`, `继续跟踪“${project.name}”`)}
      </button>
    </p>
  );
}

function ArchiveSection({
  project,
  canArchive,
}: {
  project: ProjectSummary;
  canArchive: boolean;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const archiveMutation = useMutation({
    mutationFn: () => archiveProject({ data: { projectId: project.id } }),
    onSuccess: async () => {
      if (getLastProjectId() === project.id) clearLastProjectId();
      await queryClient.invalidateQueries({
        queryKey: projectsQueryOptions().queryKey,
      });
      toast.success(t("Project archived", "项目已归档"));
      setConfirming(false);
      // Re-resolve to a remaining project via the landing redirect.
      void navigate({ to: "/" });
    },
  });

  return (
    <Section title={t("Archive", "归档")}>
      <Row
        label={t("Archive this project", "归档此项目")}
        description={
          canArchive
            ? t(
                "It leaves your workspace and its scheduled rank tracking stops. You can restore it later from the Projects page.",
                "归档后，此项目会从工作区移除，并停止定期排名跟踪。你可以在项目页恢复它。",
              )
            : t("You can't archive your only project.", "无法归档唯一的项目。")
        }
      >
        <Btn
          variant="danger"
          size="sm"
          disabled={!canArchive}
          aria-label={t(`Archive ${project.name}`, `归档 ${project.name}`)}
          onClick={() => setConfirming(true)}
        >
          {t("Archive project", "归档项目")}
        </Btn>
      </Row>
      {confirming ? (
        <ConfirmAction
          title={t(`Archive “${project.name}”?`, `归档“${project.name}”？`)}
          confirmLabel={t("Archive project", "归档项目")}
          pending={archiveMutation.isPending}
          onClose={() => setConfirming(false)}
          onConfirm={() => archiveMutation.mutate()}
        >
          {t(
            "It leaves your workspace and its scheduled rank tracking stops. Its data stays, and you can restore it from the Projects page.",
            "归档后，此项目会从工作区移除，并停止定期排名跟踪。项目数据会保留，你可以在项目页恢复它。",
          )}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}
