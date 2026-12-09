import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SparkleIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Panel } from "@/client/components/optic";
import { WebsiteResearchProgress } from "./WebsiteResearchProgress";
import { Input } from "@/client/components/ui/input";
import { Field, FieldLabel } from "@/client/components/ui/field";
import { Note } from "@/client/features/settings/optic/layout";
import { InsufficientCreditsError } from "@/client/features/billing/InsufficientCreditsError";
import { getErrorCode } from "@/client/lib/error-messages";
import { isEveryAppClientAuthMode } from "@/lib/auth-mode";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import { projectContextQueryKey } from "@/client/features/projects/project-context/shared";
import { getProjectContext } from "@/serverFunctions/projectContext";
import { WebsiteSetupReview } from "@/client/features/projects/WebsiteSetupReview";
import {
  researchProjectWebsite,
  saveProjectWebsiteSetup,
} from "@/serverFunctions/projectWebsite";
import type {
  WebsiteResearch,
  SaveProjectWebsiteSetup,
} from "@/types/schemas/projectWebsite";

export function ProjectWebsiteSetup({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [website, setWebsite] = useState("");
  const [research, setResearch] = useState<WebsiteResearch | null>(null);
  // Saved context decides which research steps run.
  const context = useQuery({
    queryKey: projectContextQueryKey(projectId),
    queryFn: () => getProjectContext({ data: { projectId } }),
  });
  const researchMutation = useMutation({
    mutationFn: () => researchProjectWebsite({ data: { projectId, website } }),
    onSuccess: setResearch,
  });
  const saveMutation = useMutation({
    mutationFn: (accepted: Omit<SaveProjectWebsiteSetup, "projectId">) =>
      saveProjectWebsiteSetup({ data: { ...accepted, projectId } }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectsQueryOptions().queryKey,
        }),
        queryClient.invalidateQueries({
          queryKey: ["projectAccess", projectId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["projectContext", projectId],
        }),
        queryClient.invalidateQueries({
          queryKey: ["aiVisibility", projectId],
        }),
      ]);
      toast.success(t("Project context saved", "已保存背景资料"));
    },
  });
  if (research)
    return (
      <WebsiteSetupReview
        projectId={projectId}
        research={research}
        saving={saveMutation.isPending}
        error={saveMutation.isError}
        onSave={(accepted) => saveMutation.mutate(accepted)}
        onBack={() => {
          setResearch(null);
          saveMutation.reset();
        }}
      />
    );
  if (researchMutation.isPending)
    return (
      <WebsiteResearchProgress
        missingOverview={
          !context.data?.sections.some(
            (section) => section.key === "business_overview",
          )
        }
        missingCompetitors={!context.data?.competitors.length}
      />
    );
  return (
    <Panel as="div" className="o-setup">
      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          researchMutation.mutate();
        }}
      >
        <div>
          <span className="o-setup-ic">
            <SparkleIcon aria-hidden />
          </span>
          <h1 className="o-setup-title">
            {t("Set up AI visibility", "设置 AI 可见度")}
          </h1>
          <p className="o-setup-lede">
            {t(
              "We’ll research your brand and find the most relevant topics to monitor.",
              "系统会研究你的品牌，并找出最值得监测的主题。",
            )}
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="project-website">
            {t("Website URL", "网站网址")}
          </FieldLabel>
          <Input
            id="project-website"
            inputMode="url"
            autoComplete="url"
            placeholder={t("Enter your website URL", "输入网站网址")}
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            required
          />
        </Field>
        {getErrorCode(researchMutation.error) === "INSUFFICIENT_CREDITS" ? (
          <InsufficientCreditsError
            title={t("We couldn’t research this website", "无法研究此网站")}
          />
        ) : (
          researchMutation.isError && (
            <Note tone="bad">
              {t(
                "We couldn’t research this website. Check the URL and provider settings, then try again.",
                "无法研究此网站。请检查网址和服务商设置后重试。",
              )}
            </Note>
          )
        )}
        <div className="space-y-3">
          <button
            type="submit"
            disabled={!website.trim()}
            className="o-btn o-btn-primary o-lg w-full"
          >
            {t("Start research", "开始研究")}
          </button>
          <p className="o-setup-hint">
            {isEveryAppClientAuthMode()
              ? t(
                  "Research and a first run of your prompts use the DataForSEO and OpenRouter keys on your Every App gateway.",
                  "研究和首次运行提示词使用 Every App 网关上的 DataForSEO 和 OpenRouter 密钥。",
                )
              : t(
                  "Research and a first run of your prompts use a small amount of usage credits.",
                  "研究和首次运行提示词会消耗少量使用积分。",
                )}
          </p>
        </div>
      </form>
    </Panel>
  );
}
