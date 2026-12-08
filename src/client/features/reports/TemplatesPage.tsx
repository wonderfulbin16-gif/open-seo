import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  WarningIcon,
  LayoutIcon,
  PlusIcon,
  ArrowClockwiseIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { cn } from "cn";
import {
  ConfirmAction,
  PageFrame,
  PageHead,
  Panel,
  PanelHead,
  SectionMessage,
  Spinner,
} from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import { formatRelativeTime } from "@/client/lib/relative-time";
import {
  deleteReportTemplate,
  listReportTemplates,
} from "@/serverFunctions/reportTemplates";
import {
  REPORT_TEMPLATE_MAX_PER_PROJECT,
  type ReportTemplate,
} from "@/types/schemas/report-templates";
import { ReportsCrumb } from "./parts";
import { reportsQueryKey, reportTemplatesQueryKey } from "./shared";
import { TemplateEditor } from "./TemplateEditor";

/** The editor's target: a template id, or "new" for a template not saved yet. */
export type TemplateSelection = string;

/**
 * The template builder: the project's templates on the left, the one being
 * written on the right, with room for a full brief. Selection lives in the
 * URL, so a refresh or a pasted link opens the same template.
 */
export function TemplatesPage({
  projectId,
  selected,
  onSelect,
}: {
  projectId: string;
  selected: TemplateSelection | undefined;
  onSelect: (selection: TemplateSelection | undefined) => void;
}) {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const [dirty, setDirty] = useState(false);
  // A pick made while the editor holds unsaved changes waits for a confirm.
  const [pendingPick, setPendingPick] = useState<TemplateSelection | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<ReportTemplate | null>(
    null,
  );

  const templatesQuery = useQuery({
    queryKey: reportTemplatesQueryKey(projectId),
    queryFn: () => listReportTemplates({ data: { projectId } }),
    staleTime: 0,
  });

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: reportTemplatesQueryKey(projectId),
      }),
      // The reports list renders the template name in its Type column.
      queryClient.invalidateQueries({ queryKey: reportsQueryKey(projectId) }),
    ]);

  const deleteMutation = useMutation({
    mutationFn: (templateId: string) =>
      deleteReportTemplate({ data: { projectId, templateId } }),
    onSuccess: async (_result, templateId) => {
      captureClientEvent("report_template:deleted", {
        project_id: projectId,
        template_id: templateId,
      });
      toast.success(t("Template deleted", "已删除模板"));
      setPendingDelete(null);
      setDirty(false);
      await invalidate();
      onSelect(undefined);
    },
  });

  const templates = templatesQuery.data?.templates;
  // An unknown id (deleted elsewhere, or a stale link) falls back to the first.
  const active: TemplateSelection | null = !templates
    ? null
    : selected === "new"
      ? "new"
      : (templates.find((template) => template.id === selected)?.id ??
        templates[0]?.id ??
        "new");
  const activeTemplate = templates?.find((template) => template.id === active);
  const atCap = (templates?.length ?? 0) >= REPORT_TEMPLATE_MAX_PER_PROJECT;

  const pick = (selection: TemplateSelection) => {
    if (selection === active) return;
    if (dirty) setPendingPick(selection);
    else onSelect(selection);
  };

  let body;
  if (templatesQuery.isPending) {
    body = <TemplatesLoading />;
  } else if (!templates || active === null) {
    body = (
      <Panel>
        <SectionMessage
          icon={WarningIcon}
          tone="bad"
          title={t("Couldn't load your templates", "无法加载你的模板")}
          actions={
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              disabled={templatesQuery.isFetching}
              onClick={() => void templatesQuery.refetch()}
            >
              {templatesQuery.isFetching ? (
                <Spinner size="xs" />
              ) : (
                <ArrowClockwiseIcon aria-hidden />
              )}
              {t("Try again", "重试")}
            </button>
          }
        >
          {getStandardErrorMessage(
            templatesQuery.error,
            t("Something went wrong.", "出现错误，请重试。"),
          )}
        </SectionMessage>
      </Panel>
    );
  } else {
    body = (
      <div className="o-tp">
        <Panel className="o-tp-list" labelledBy="tp-list-title">
          <PanelHead
            id="tp-list-title"
            title={t("Templates", "模板")}
            count={
              templates.length > 0
                ? t(
                    `${templates.length} of ${REPORT_TEMPLATE_MAX_PER_PROJECT}`,
                    `${templates.length} / ${REPORT_TEMPLATE_MAX_PER_PROJECT}`,
                  )
                : null
            }
          />
          {templates.length === 0 ? (
            <div className="o-tp-intro">
              <span className="o-tp-intro-ic">
                <LayoutIcon aria-hidden />
              </span>
              <h3>{t("No templates yet", "暂无模板")}</h3>
              <p>
                {t(
                  "A template is a brief for a kind of report you send often: who it is for, which sections it has and how it sounds. Write your first one in the editor.",
                  "模板用于定义常用报告的受众、章节和行文风格。请在编辑器中编写第一个模板。",
                )}
              </p>
            </div>
          ) : (
            <ul className="o-tp-items" aria-label={t("Templates", "模板")}>
              {templates.map((template) => (
                <li key={template.id}>
                  <button
                    type="button"
                    className="o-tp-item"
                    aria-current={template.id === active ? "true" : undefined}
                    onClick={() => pick(template.id)}
                  >
                    <i className="o-row-lens" aria-hidden />
                    <b>{template.name}</b>
                    <span>{template.description}</span>
                    <small>
                      {t("Updated", "更新时间")}{" "}
                      {formatRelativeTime(template.updatedAt, locale)}
                    </small>
                  </button>
                </li>
              ))}
              {active === "new" ? (
                <li>
                  <span className="o-tp-item o-tp-draft" aria-current="true">
                    <i className="o-row-lens" aria-hidden />
                    <b>{t("New template", "新建模板")}</b>
                    <span>{t("Not saved yet", "尚未保存")}</span>
                  </span>
                </li>
              ) : null}
            </ul>
          )}
          <p className="o-tp-note">
            {t(
              "Your agent follows a template when you name it, or ask for the kind of report it describes.",
              "当你点名使用某个模板，或要求生成与之匹配的报告时，智能体会遵循该模板。",
            )}
          </p>
        </Panel>

        <TemplateEditor
          key={active}
          projectId={projectId}
          template={activeTemplate}
          otherNames={templates
            .filter((template) => template.id !== active)
            .map((template) => template.name)}
          onDirtyChange={setDirty}
          onSaved={async (templateId) => {
            setDirty(false);
            await invalidate();
            onSelect(templateId);
          }}
          onCancelNew={
            templates.length > 0 ? () => onSelect(undefined) : undefined
          }
          onDelete={
            activeTemplate ? () => setPendingDelete(activeTemplate) : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="o-area-reports">
      <PageFrame
        head={
          <PageHead
            parent={<ReportsCrumb projectId={projectId} />}
            title={t("Report templates", "报告模板")}
            actions={
              <div className="o-rd-actions">
                <button
                  type="button"
                  className="o-btn o-btn-secondary"
                  disabled={!templates || atCap || active === "new"}
                  title={
                    atCap
                      ? t(
                          `A project holds up to ${REPORT_TEMPLATE_MAX_PER_PROJECT} templates. Delete one to add another.`,
                          `每个项目最多可保存 ${REPORT_TEMPLATE_MAX_PER_PROJECT} 个模板。请先删除一个现有模板。`,
                        )
                      : undefined
                  }
                  onClick={() => pick("new")}
                >
                  <PlusIcon aria-hidden />
                  {t("New template", "新建模板")}
                </button>
              </div>
            }
          />
        }
      >
        {body}
      </PageFrame>

      {pendingPick !== null ? (
        <ConfirmAction
          title={t("Discard your changes?", "放弃你的更改？")}
          confirmLabel={t("Discard changes", "放弃更改")}
          onClose={() => setPendingPick(null)}
          onConfirm={() => {
            setDirty(false);
            onSelect(pendingPick);
            setPendingPick(null);
          }}
        />
      ) : null}

      {pendingDelete ? (
        <ConfirmAction
          title={t(
            `Delete “${pendingDelete.name}”?`,
            `删除“${pendingDelete.name}”？`,
          )}
          confirmLabel={t("Delete template", "删除模板")}
          pending={deleteMutation.isPending}
          onClose={() => setPendingDelete(null)}
          onConfirm={() => deleteMutation.mutate(pendingDelete.id)}
        >
          {t(
            "Agents can no longer follow it. Reports already written from it stay as they are.",
            "删除后，智能体将无法再使用此模板。已生成的报告会保留。",
          )}
        </ConfirmAction>
      ) : null}
    </div>
  );
}

function TemplatesLoading() {
  const { t } = useLocale();
  return (
    <div className="o-tp" aria-busy>
      <Panel className="o-tp-list">
        <PanelHead title={t("Templates", "模板")} />
        <div className="o-tp-items" aria-hidden>
          {[64, 48].map((width, index) => (
            <div key={index} className={cn("o-tp-item", "o-tp-ghost")}>
              <span className="o-ghost" style={{ width: `${width}%` }} />
              <span className="o-ghost" style={{ width: "88%" }} />
              <span className="o-ghost" style={{ width: 80, height: 6 }} />
            </div>
          ))}
        </div>
      </Panel>
      <Panel className="o-tp-editor">
        <PanelHead
          title={<span className="o-ghost" style={{ width: 180 }} />}
        />
        <div className="o-tp-fields" aria-hidden>
          {[40, 40, 280].map((height, index) => (
            <div key={index} className="o-fld">
              <span className="o-ghost" style={{ width: 90 }} />
              <span
                className="o-ghost"
                style={{ height, marginTop: 10, borderRadius: 9 }}
              />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
