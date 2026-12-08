import { useLocale } from "@/client/lib/locale";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Btn, GlassDialog } from "@/client/components/optic";
import {
  getLastProjectId,
  setLastProjectId,
} from "@/client/lib/active-project";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import {
  DEFAULT_LOCATION_CODE,
  getLanguageCode,
} from "@/client/features/keywords/locations";
import { ProjectMarketFields } from "@/client/features/projects/ProjectMarketFields";
import { toastInitialAudit } from "@/client/features/projects/initialAuditToast";
import { createProject } from "@/serverFunctions/projects";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";

function createProjectSchema(nameRequired: string) {
  return z.object({
    name: z.string().trim().min(1, nameRequired),
    domain: z.string(),
    market: z.object({ locationCode: z.number(), languageCode: z.string() }),
  });
}

export function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // A new project starts in the market of the project the user is working in.
  const projects = useQuery(projectsQueryOptions());
  const currentProject = projects.data?.find(
    (project) => project.id === getLastProjectId(),
  );

  const createMutation = useMutation({
    mutationFn: (values: z.infer<ReturnType<typeof createProjectSchema>>) =>
      createProject({
        data: {
          name: values.name.trim(),
          domain: values.domain.trim() || undefined,
          ...values.market,
        },
      }),
    // The form shows field errors inline and toasts the rest itself.
    meta: { errorToast: false },
    onSuccess: async (created) => {
      setLastProjectId(created.id);
      await queryClient.invalidateQueries({
        queryKey: projectsQueryOptions().queryKey,
      });
      await queryClient.invalidateQueries({
        queryKey: ["dashboardActivation"],
      });
      onClose();
      toast.success(t("Project created", "项目已创建"));
      toastInitialAudit(created.initialAudit, t);
      // Continue setup through the new project’s dashboard.
      void navigate({
        to: "/p/$projectId",
        params: { projectId: created.id },
      });
    },
  });

  const form = useAppForm({
    defaultValues: {
      name: "",
      domain: "",
      market: {
        locationCode: currentProject?.locationCode ?? DEFAULT_LOCATION_CODE,
        languageCode:
          currentProject?.languageCode ??
          getLanguageCode(DEFAULT_LOCATION_CODE),
      },
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: createProjectSchema(
        t("Project name is required", "请输入项目名称"),
      ),
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        await createMutation.mutateAsync(value);
      } catch (error) {
        // The server sends the error code; the form supplies the field message.
        const code = getErrorCode(error);
        const fields: Record<string, string> | undefined =
          code === "VALIDATION_ERROR"
            ? {
                domain: t(
                  "Enter a valid domain, like acme.com.",
                  "请输入有效域名，例如 acme.com。",
                ),
              }
            : code === "CONFLICT"
              ? {
                  name: t(
                    'A project named "Default" with no domain already exists. Pick a different name or add a domain.',
                    "已存在一个名为“Default”且未设置域名的项目。请选择其他名称或添加域名。",
                  ),
                }
              : undefined;
        if (fields) {
          formApi.setErrorMap({ onSubmit: { fields } });
        } else {
          toast.error(getStandardErrorMessage(error));
        }
      }
    },
  });

  return (
    <GlassDialog
      title={t("New project", "新建项目")}
      busy={createMutation.isPending}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form>
          <div className="o-ws-fields">
            <form.AppField name="name">
              {(field) => (
                <field.TextField
                  label={t("Name", "项目名称")}
                  placeholder="Acme Inc."
                  maxLength={120}
                  required
                  autoFocus
                />
              )}
            </form.AppField>

            <form.AppField name="domain">
              {(field) => (
                <field.TextField
                  label={
                    <>
                      {t("Website", "网站")}
                      <span className="o-ws-opt">{t("optional", "选填")}</span>
                    </>
                  }
                  description={
                    isEveryAppClientAuthMode()
                      ? t(
                          "Adding your website starts a 50-page site audit.",
                          "添加网站后，将开始审计 50 个页面。",
                        )
                      : t(
                          "Adding your website starts a 50-page scan with JavaScript rendering. Rendering uses your credits.",
                          "添加网站后，将使用 JavaScript 渲染扫描 50 个页面。渲染会消耗你的额度。",
                        )
                  }
                  placeholder="example.com"
                  maxLength={255}
                />
              )}
            </form.AppField>

            <div className="o-ws-market-field">
              <form.Field name="market">
                {(field) => (
                  <ProjectMarketFields
                    value={field.state.value}
                    onChange={field.handleChange}
                  />
                )}
              </form.Field>
              <p className="o-ws-hint">
                {t(
                  "Keyword, SERP, and domain data uses this country and language unless a call asks for a different one. Change it later in project settings.",
                  "关键词、搜索结果和域名数据默认使用此国家或地区及语言。你可以在项目设置中修改，也可以在查询时另行指定。",
                )}
              </p>
            </div>
          </div>

          <div className="o-dialog-actions">
            <Btn
              variant="quiet"
              onClick={onClose}
              disabled={createMutation.isPending}
            >
              {t("Cancel", "取消")}
            </Btn>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Btn type="submit" variant="primary" pending={isSubmitting}>
                  {t("Create project", "创建项目")}
                </Btn>
              )}
            </form.Subscribe>
          </div>
        </form.Form>
      </form.AppForm>
    </GlassDialog>
  );
}
