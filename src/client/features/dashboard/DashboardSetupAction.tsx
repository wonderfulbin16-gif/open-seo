import { useLocale } from "@/client/lib/locale";
import { useId, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAgentSetupPrompt } from "@/client/features/ai-mcp/agentSetupPrompt";
import {
  AGENT_SETUP_DESCRIPTION,
  AGENT_SETUP_DESCRIPTION_ZH,
  AGENT_SETUP_DOCS_URL,
} from "@/client/features/ai-mcp/AgentSetupPanel";
import { CreateProjectModal } from "@/client/features/projects/CreateProjectModal";
import { InviteTeammateModal } from "@/client/features/team/InviteTeammateModal";
import { Collapsible } from "@base-ui/react/collapsible";
import { CaretRightIcon } from "@phosphor-icons/react";
import { organizationContextQueryOptions } from "@/client/features/team/organizationQueries";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { captureClientEvent } from "@/client/lib/posthog";
import { hasOrgPermission } from "@/lib/org-permissions";
import type { DashboardSetupStep } from "@/types/schemas/dashboard";
import { parseResearchTarget } from "@/shared/researchScope";
import { CopyButton } from "@/client/components/optic";
import { DashboardSkillsAction } from "./DashboardSkillsAction";

const projectPrompt = `Use OpenSEO to set up a separate project for each website below. List my existing projects first and reuse matches so you don’t create duplicates. Set the country and language for each site, and ask me about anything missing.

Replace this list with my websites:
- Project name — website — country — language`;

export function DashboardSetupAction({
  step,
  projectId,
  domain,
  onComplete,
}: {
  step: DashboardSetupStep;
  projectId: string;
  domain: string | null;
  onComplete: () => void;
}) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const org = useQuery(organizationContextQueryOptions());
  // Research steps open the page with the user's input already applied, so
  // the research runs on arrival and completes the step.
  if (step === "competitor")
    return (
      <StepInputForm
        description={t(
          "Explore a competitor’s domain to discover the topics they rank for and the websites linking to them.",
          "查看竞争对手的域名，了解其排名主题和外链来源。",
        )}
        label={t("Competitor website", "竞争对手网站")}
        placeholder="competitor.com"
        submitLabel={t("Explore competitor", "查看竞争对手")}
        validate={(value) => validateDomain(value, t)}
        onSubmit={(value) => {
          onComplete();
          void navigate({
            to: "/p/$projectId/domain",
            params: { projectId },
            search: { domain: parseDomain(value) },
          });
        }}
      />
    );
  if (step === "keywords")
    return (
      <StepInputForm
        description={t(
          "Start from one keyword that describes what you offer. You’ll get related searches with volume and difficulty.",
          "输入一个能描述产品或服务的关键词，即可查看相关搜索词及其搜索量和难度。",
        )}
        label={t("Seed keyword", "种子关键词")}
        placeholder={t("e.g. running shoes", "例如：跑鞋")}
        submitLabel={t("Get keyword ideas", "查找关键词灵感")}
        validate={(value) =>
          value.trim()
            ? undefined
            : t("Enter a keyword to start from", "请输入一个种子关键词")
        }
        onSubmit={(value) => {
          onComplete();
          void navigate({
            to: "/p/$projectId/keywords",
            params: { projectId },
            search: { q: value.trim() },
          });
        }}
      />
    );
  if (step === "audit")
    return (
      <StepInputForm
        description={t(
          "Crawl your site to find broken links, missing tags, and pages search engines can’t index. You can adjust the crawl size before it starts.",
          "抓取你的网站，查找失效链接、缺失标签和搜索引擎无法收录的页面。开始前可调整抓取范围。",
        )}
        label={t("Site URL", "网站网址")}
        placeholder="https://example.com"
        defaultValue={domain ? `https://${domain}` : ""}
        submitLabel={t("Set up audit", "设置审计")}
        validate={(value) => validateDomain(value, t)}
        onSubmit={(value) => {
          onComplete();
          void navigate({
            to: "/p/$projectId/audit",
            params: { projectId },
            search: { url: value.trim() },
          });
        }}
      />
    );
  if (step === "mcp")
    return (
      <div className="o-dash-action">
        <p>{t(AGENT_SETUP_DESCRIPTION, AGENT_SETUP_DESCRIPTION_ZH)}</p>
        <div className="o-dash-action-row">
          <CopyButton
            variant="primary"
            value={getAgentSetupPrompt(
              typeof window === "undefined"
                ? "https://app.openseo.so"
                : window.location.origin,
            )}
            label={t("Copy setup prompt", "复制设置提示词")}
            successMessage={t("Setup prompt copied", "已复制设置提示词")}
            onCopy={() =>
              captureClientEvent("onboarding:setup_prompt_copy", {
                source: "dashboard",
              })
            }
          />
          <a
            className="o-btn o-btn-quiet o-sm"
            href={AGENT_SETUP_DOCS_URL}
            target="_blank"
            rel="noreferrer"
          >
            {t("Manual setup", "手动设置")}
          </a>
        </div>
      </div>
    );
  if (step === "skills") return <DashboardSkillsAction domain={domain} />;

  const canManage =
    org.data &&
    hasOrgPermission(
      org.data.role,
      step === "project" ? { project: ["create"] } : { invitation: ["create"] },
    );
  if (!canManage)
    return (
      <div className="o-dash-action">
        <p>
          {org.isPending
            ? t("Checking workspace permissions…", "正在检查工作区权限…")
            : org.isError
              ? getStandardErrorMessage(org.error)
              : t(
                  "Ask an organization owner or admin to help with this step.",
                  "请组织所有者或管理员协助完成这一步。",
                )}
        </p>
      </div>
    );
  if (step === "project") {
    const localizedProjectPrompt = t(
      projectPrompt,
      `请用 OpenSEO 为下列每个网站单独创建项目。先列出我的现有项目，并复用匹配的项目，以免重复创建。为每个网站设置国家或地区和数据语言，缺失的信息请向我确认。

将以下列表换成我的网站：
- 项目名称 — 网站 — 国家或地区 — 数据语言`,
    );
    return (
      <div className="o-dash-action">
        <p>
          {t(
            "Keep each website’s research, rankings, and connections in its own project. Use the project switcher in the sidebar → New project anytime.",
            "在各自的项目中管理每个网站的研究、排名和集成。你可以随时用侧栏的项目选择器新建项目。",
          )}
        </p>
        <div className="o-dash-action-row">
          <button
            type="button"
            className="o-btn o-btn-primary o-sm"
            onClick={() => setShowModal(true)}
          >
            {t("Create another project", "创建另一个项目")}
          </button>
        </div>
        <Collapsible.Root className="o-dash-disclose o-dash-boxed">
          <Collapsible.Trigger className="o-dash-disclose-t">
            <CaretRightIcon className="o-chev" aria-hidden />
            {t(
              "Have a list of websites? Let your agent set them up.",
              "已有网站列表？让 AI 助手批量创建项目。",
            )}
          </Collapsible.Trigger>
          <Collapsible.Panel className="o-dash-disclose-body">
            <p>
              <Link to="/ai" className="o-dash-inline-link">
                {t("Connect your agent", "连接 AI 助手")}
              </Link>
              {t(
                ", then paste this prompt with your list of websites.",
                "，然后将网站列表加入下方提示词并粘贴给助手。",
              )}
            </p>
            <pre className="o-dash-prompt">{localizedProjectPrompt}</pre>
            <div className="o-dash-action-row">
              <CopyButton
                value={localizedProjectPrompt}
                label={t("Copy project prompt", "复制项目提示词")}
                successMessage={t("Project prompt copied", "已复制项目提示词")}
              />
            </div>
          </Collapsible.Panel>
        </Collapsible.Root>
        {showModal && (
          <CreateProjectModal onClose={() => setShowModal(false)} />
        )}
      </div>
    );
  }
  return (
    <div className="o-dash-action">
      <p>
        {t(
          "Bring a teammate into your workspace to share projects, research, and results.",
          "邀请团队成员加入工作区，共享项目、研究和结果。",
        )}
      </p>
      <div className="o-dash-action-row">
        <button
          type="button"
          className="o-btn o-btn-primary o-sm"
          onClick={() => setShowModal(true)}
        >
          {t("Invite a teammate", "邀请成员")}
        </button>
      </div>
      {showModal && (
        <InviteTeammateModal
          onClose={() => setShowModal(false)}
          onInvited={() => {
            void queryClient.invalidateQueries({
              queryKey: ["organization-team"],
            });
            void queryClient.invalidateQueries({
              queryKey: ["dashboardActivation"],
            });
          }}
        />
      )}
    </div>
  );
}

function validateDomain(
  value: string,
  t: (english: string, chinese: string) => string,
) {
  const parsed = parseResearchTarget(value);
  if (parsed.ok) return undefined;
  switch (parsed.message) {
    case "Enter a domain or URL":
      return t(parsed.message, "请输入域名或网址");
    case "Enter a valid domain like example.com":
      return t(parsed.message, "请输入有效的域名，例如 example.com");
    case "URLs with embedded credentials are not supported":
      return t(parsed.message, "网址中不能包含用户名或密码");
    default:
      return parsed.message;
  }
}

function parseDomain(value: string) {
  const parsed = parseResearchTarget(value);
  return parsed.ok ? parsed.target.hostname : value.trim();
}

function StepInputForm({
  description,
  label,
  placeholder,
  defaultValue = "",
  submitLabel,
  validate,
  onSubmit,
}: {
  description: string;
  label: string;
  placeholder: string;
  defaultValue?: string;
  submitLabel: string;
  validate: (value: string) => string | undefined;
  onSubmit: (value: string) => void;
}) {
  const form = useForm({
    defaultValues: { value: defaultValue },
    onSubmit: ({ value }) => onSubmit(value.value),
  });
  const id = useId();
  return (
    <form
      className="o-dash-action"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <p>{description}</p>
      <form.Field
        name="value"
        validators={{
          // Stay quiet while the user is still typing; validate on submit, and
          // keep validating live after the first attempt.
          onChange: ({ value, fieldApi }) =>
            fieldApi.form.state.submissionAttempts > 0
              ? validate(value)
              : undefined,
        }}
      >
        {(field) => {
          const error = field.state.meta.errors.join(", ");
          return (
            <div className="o-dash-form">
              <label htmlFor={id} className="o-dash-label">
                {label}
              </label>
              <div className="o-dash-form-row">
                <div className="o-dash-form-field">
                  <span
                    className="o-field o-dash-input"
                    data-invalid={error ? "" : undefined}
                  >
                    <input
                      id={id}
                      type="text"
                      maxLength={255}
                      autoComplete="off"
                      placeholder={placeholder}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${id}-error` : undefined}
                    />
                  </span>
                  {error ? (
                    <p className="o-dash-field-error" id={`${id}-error`}>
                      {error}
                    </p>
                  ) : null}
                </div>
                <form.Subscribe selector={(state) => state.canSubmit}>
                  {(canSubmit) => (
                    <button
                      type="submit"
                      className="o-btn o-btn-primary"
                      disabled={!canSubmit}
                    >
                      {submitLabel}
                    </button>
                  )}
                </form.Subscribe>
              </div>
            </div>
          );
        }}
      </form.Field>
    </form>
  );
}
