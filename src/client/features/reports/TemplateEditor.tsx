import { useLocale } from "@/client/lib/locale";
import { useEffect, useId, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { revalidateLogic, useStore } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { z } from "zod";
import { Panel, PanelHead, Spinner } from "@/client/components/optic";
import { useAppForm } from "@/client/components/form/useAppForm";
import { getFieldError } from "@/client/lib/forms";
import { captureClientEvent } from "@/client/lib/posthog";
import { formatRelativeTime } from "@/client/lib/relative-time";
import { saveReportTemplate } from "@/serverFunctions/reportTemplates";
import {
  REPORT_TEMPLATE_MAX_DESCRIPTION_CHARS,
  REPORT_TEMPLATE_MAX_INSTRUCTIONS_CHARS,
  REPORT_TEMPLATE_MAX_NAME_CHARS,
  type ReportTemplate,
} from "@/types/schemas/report-templates";
import { Field, TextArea, TextInput } from "./fields";
import { fullDate } from "./format";
import {
  INSTRUCTIONS_PLACEHOLDER,
  INSTRUCTIONS_PLACEHOLDER_ZH,
  OUTLINE,
} from "./template-instructions";

const TEMPLATE_VALIDATION = {
  name: ["Give the template a name.", "请输入模板名称。"],
  duplicateName: [
    "Another template in this project has this name.",
    "此项目中已有同名模板。",
  ],
  description: [
    "Say in one line when to use this template.",
    "请用一行说明此模板的适用场景。",
  ],
  instructions: [
    "Say who the report is for and which sections it has.",
    "请说明报告的受众和所需章节。",
  ],
} as const;

// Shape, plus the one rule the page can check itself: names are unique in a
// project, ignoring case, as the service enforces. Any other refusal comes back
// from the service and shows under the form.
function formSchema(takenNames: Set<string>) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, TEMPLATE_VALIDATION.name[0])
      .refine(
        (name) => !takenNames.has(name.toLowerCase()),
        TEMPLATE_VALIDATION.duplicateName[0],
      ),
    description: z.string().trim().min(1, TEMPLATE_VALIDATION.description[0]),
    instructions: z.string().trim().min(1, TEMPLATE_VALIDATION.instructions[0]),
  });
}
type Values = z.infer<ReturnType<typeof formSchema>>;

function formatTemplateFieldError(
  errors: readonly unknown[],
  t: ReturnType<typeof useLocale>["t"],
): string | null {
  const message = getFieldError(errors);
  const known = Object.values(TEMPLATE_VALIDATION).find(
    ([english]) => english === message,
  );
  return known ? t(known[0], known[1]) : message;
}

const hasLine = (text: string, start: string) => {
  const key = start.split(/[,:]/)[0].toLowerCase();
  return text
    .split("\n")
    .some((line) => line.trim().toLowerCase().startsWith(key));
};

export function TemplateEditor({
  projectId,
  template,
  otherNames,
  onDirtyChange,
  onSaved,
  onCancelNew,
  onDelete,
}: {
  projectId: string;
  /** The template being edited, or undefined for a new one. */
  template?: ReportTemplate;
  /** The project's other template names, which this one may not reuse. */
  otherNames: string[];
  onDirtyChange: (dirty: boolean) => void;
  onSaved: (templateId: string) => Promise<void>;
  /** Leaves a new, unsaved template, when there are others to go back to. */
  onCancelNew?: () => void;
  onDelete?: () => void;
}) {
  const { locale, t } = useLocale();
  const fieldError = (errors: readonly unknown[]) =>
    formatTemplateFieldError(errors, t);
  const id = useId();
  const instructionsRef = useRef<HTMLTextAreaElement>(null);
  const initial: Values = {
    name: template?.name ?? "",
    description: template?.description ?? "",
    instructions: template?.instructions ?? "",
  };

  const saveMutation = useMutation({
    // Shown under the form, beside the button that failed.
    meta: { errorToast: false },
    // A refusal (duplicate name, the cap) comes back as `{ ok: false }`
    // rather than an error, because thrown errors reach the client stripped
    // to their code.
    mutationFn: async (values: Values) => {
      const result = await saveReportTemplate({
        data: { projectId, templateId: template?.id, ...values },
      });
      if (!result.ok) throw new Error(result.message);
      return result;
    },
    onSuccess: async (result) => {
      captureClientEvent("report_template:saved", {
        project_id: projectId,
        is_update: !result.created,
        source: "app",
      });
      toast.success(
        result.created
          ? t("Template created", "已创建模板")
          : t("Template saved", "已保存模板"),
      );
      await onSaved(result.templateId);
    },
  });

  const form = useAppForm({
    defaultValues: initial,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: formSchema(
        new Set(otherNames.map((name) => name.toLowerCase())),
      ),
    },
    onSubmit: ({ value }) =>
      saveMutation.mutateAsync({
        name: value.name.trim(),
        description: value.description.trim(),
        instructions: value.instructions.trim(),
      }),
  });

  const values = useStore(form.store, (state) => state.values);
  const dirty =
    values.name.trim() !== initial.name ||
    values.description.trim() !== initial.description ||
    values.instructions.trim() !== initial.instructions;
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const missing = OUTLINE.filter(
    (item) => !hasLine(values.instructions, item.start),
  );
  const addLine = (start: string) => {
    const current = form.getFieldValue("instructions");
    const next = `${current.replace(/\s+$/, "")}${current.trim() ? "\n" : ""}${start}`;
    form.setFieldValue("instructions", next);
    requestAnimationFrame(() => {
      const el = instructionsRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(next.length, next.length);
    });
  };

  const isNew = !template;
  const errorMessage = saveMutation.isError
    ? saveMutation.error instanceof Error && saveMutation.error.message
      ? saveMutation.error.message
      : t("Couldn't save the template. Try again.", "无法保存模板，请重试。")
    : null;

  return (
    <Panel className="o-tp-editor" labelledBy={`${id}-title`}>
      <form.AppForm>
        <form.Form className="o-tp-form">
          <PanelHead
            id={`${id}-title`}
            title={isNew ? t("New template", "新建模板") : template.name}
            actions={
              onDelete ? (
                <button
                  type="button"
                  className="o-btn o-btn-quiet o-sm"
                  onClick={onDelete}
                >
                  <TrashIcon aria-hidden />
                  {t("Delete", "删除")}
                </button>
              ) : null
            }
          >
            {template ? (
              <span
                className="o-tp-when"
                title={fullDate(template.updatedAt, locale)}
              >
                {t("Updated", "更新时间")}{" "}
                {formatRelativeTime(template.updatedAt, locale)}
              </span>
            ) : null}
          </PanelHead>

          <div className="o-tp-fields">
            <form.Field name="name">
              {(field) => {
                const error = fieldError(field.state.meta.errors);
                return (
                  <Field
                    id={`${id}-name`}
                    label={t("Name", "名称")}
                    error={error}
                    count={{
                      value: field.state.value.length,
                      max: REPORT_TEMPLATE_MAX_NAME_CHARS,
                    }}
                  >
                    <TextInput
                      id={`${id}-name`}
                      name={field.name}
                      value={field.state.value}
                      placeholder={t(
                        "e.g. Monthly client check-in",
                        "例如：客户月度回顾",
                      )}
                      maxLength={REPORT_TEMPLATE_MAX_NAME_CHARS}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${id}-name-hint` : undefined}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                    />
                  </Field>
                );
              }}
            </form.Field>

            <form.Field name="description">
              {(field) => {
                const error = fieldError(field.state.meta.errors);
                return (
                  <Field
                    id={`${id}-description`}
                    label={t("When to use it", "适用场景")}
                    hint={t(
                      "One line. This is what an agent reads to decide whether this template fits.",
                      "请用一行说明适用场景。智能体会根据这段描述选择模板。",
                    )}
                    error={error}
                    count={{
                      value: field.state.value.length,
                      max: REPORT_TEMPLATE_MAX_DESCRIPTION_CHARS,
                    }}
                  >
                    <TextInput
                      id={`${id}-description`}
                      name={field.name}
                      value={field.state.value}
                      placeholder={t(
                        "e.g. The monthly update we send retainer clients.",
                        "例如：发送给长期服务客户的每月进展",
                      )}
                      maxLength={REPORT_TEMPLATE_MAX_DESCRIPTION_CHARS}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={`${id}-description-hint`}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                    />
                  </Field>
                );
              }}
            </form.Field>

            <form.Field name="instructions">
              {(field) => {
                const error = fieldError(field.state.meta.errors);
                return (
                  <Field
                    id={`${id}-instructions`}
                    label={t("Instructions", "生成说明")}
                    meta={
                      missing.length > 0 ? (
                        <span className="o-tp-outline">
                          <span>{t("Add a line", "添加一行")}</span>
                          {missing.map((item) => (
                            <button
                              key={item.label}
                              type="button"
                              className="o-tp-line"
                              onClick={() => addLine(item.start)}
                            >
                              <PlusIcon aria-hidden />
                              {t(item.label, item.labelZh)}
                            </button>
                          ))}
                        </span>
                      ) : null
                    }
                    hint={
                      <>
                        {t(
                          "Brand voice for the whole project lives in",
                          "整个项目的品牌语气可在以下位置设置",
                        )}{" "}
                        <Link
                          className="o-tp-link"
                          to="/p/$projectId/context"
                          params={{ projectId }}
                          hash="writing_preferences"
                        >
                          {t(
                            "Context › Writing preferences",
                            "背景资料 › 写作偏好",
                          )}
                        </Link>
                        {t(".", "。")}
                      </>
                    }
                    error={error}
                    count={{
                      value: field.state.value.length,
                      max: REPORT_TEMPLATE_MAX_INSTRUCTIONS_CHARS,
                    }}
                  >
                    <TextArea
                      ref={instructionsRef}
                      id={`${id}-instructions`}
                      name={field.name}
                      className="o-tp-brief"
                      value={field.state.value}
                      placeholder={t(
                        INSTRUCTIONS_PLACEHOLDER,
                        INSTRUCTIONS_PLACEHOLDER_ZH,
                      )}
                      maxLength={REPORT_TEMPLATE_MAX_INSTRUCTIONS_CHARS}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={`${id}-instructions-hint`}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                    />
                  </Field>
                );
              }}
            </form.Field>
          </div>

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <footer className="o-tp-foot">
                {errorMessage ? (
                  <p className="o-tp-error" role="alert">
                    {errorMessage}
                  </p>
                ) : dirty ? (
                  <p className="o-tp-unsaved">
                    <i aria-hidden />
                    {t("Unsaved changes", "有未保存的更改")}
                  </p>
                ) : null}
                <span className="o-grow" />
                {isNew && onCancelNew ? (
                  <button
                    type="button"
                    className="o-btn o-btn-quiet"
                    disabled={submitting}
                    onClick={onCancelNew}
                  >
                    {t("Cancel", "取消")}
                  </button>
                ) : !isNew && dirty ? (
                  <button
                    type="button"
                    className="o-btn o-btn-quiet"
                    disabled={submitting}
                    onClick={() => {
                      saveMutation.reset();
                      form.reset(initial);
                    }}
                  >
                    {t("Discard changes", "放弃更改")}
                  </button>
                ) : null}
                <button
                  type="submit"
                  className="o-btn o-btn-primary"
                  disabled={submitting || !dirty}
                >
                  {submitting ? <Spinner size="xs" /> : null}
                  {isNew
                    ? t("Create template", "创建模板")
                    : t("Save changes", "保存更改")}
                </button>
              </footer>
            )}
          </form.Subscribe>
        </form.Form>
      </form.AppForm>
    </Panel>
  );
}
