import { useLocale } from "@/client/lib/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import { revalidateLogic } from "@tanstack/react-form";
import { useAppForm } from "@/client/components/form/useAppForm";
import {
  checkIndexNowKeyFiles,
  getIndexNowSetup,
  setUpIndexNow,
  submitIndexNowUrls,
} from "@/serverFunctions/indexnow";
import { IndexNowKeyFileStep } from "./IndexNowKeyFileStep";
import { Step } from "@/client/features/every-app/Step";
import { getFieldError } from "@/client/lib/forms";
import { Btn, btnClass, CopyButton } from "@/client/components/optic";
import { LoadError, Row, Section } from "./optic/layout";

function urlSubmissionSchema(urlRequired: string) {
  return z.object({
    urls: z
      .string()
      .refine((value) => splitUrls(value).length > 0, urlRequired),
  });
}

function splitUrls(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

const AGENT_PROMPT = "Submit the pages I just published to IndexNow.";

const pluralUrls = (count: number) => `${count} URL${count === 1 ? "" : "s"}`;

/**
 * IndexNow tells Bing and the other participating engines which pages
 * changed. The site proves ownership by hosting the project's key file.
 */
export function IndexNowSettings({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const urlsId = useId();
  const setupQueryKey = ["indexnow-setup", projectId];
  const setupQuery = useQuery({
    queryKey: setupQueryKey,
    queryFn: () => getIndexNowSetup({ data: { projectId } }),
    // Website edits elsewhere don't invalidate this, so refetch on each visit.
    staleTime: 0,
  });

  const setUpMutation = useMutation({
    mutationFn: () => setUpIndexNow({ data: { projectId } }),
    onSuccess: (setup) => queryClient.setQueryData(setupQueryKey, setup),
  });

  const keyFilesQueryKey = ["indexnow-key-files", projectId];
  const hasKey = Boolean(setupQuery.data?.domain && setupQuery.data.key);
  const keyFilesQuery = useQuery({
    queryKey: keyFilesQueryKey,
    queryFn: () => checkIndexNowKeyFiles({ data: { projectId } }),
    enabled: hasKey,
  });

  const submitMutation = useMutation({
    mutationFn: (urls: string[]) =>
      submitIndexNowUrls({ data: { projectId, urls } }),
  });

  const form = useAppForm({
    defaultValues: { urls: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: urlSubmissionSchema(
        t("Enter at least one URL.", "请至少输入一个网址。"),
      ),
    },
    onSubmit: async ({ value, formApi }) => {
      const result = await submitMutation.mutateAsync(splitUrls(value.urls));
      const failed = result.hosts.filter((host) => host.status === "failed");
      const sent = result.hosts
        .filter((host) => host.status === "submitted")
        .reduce((count, host) => count + host.urlCount, 0);

      for (const host of failed) {
        toast.error(t("Couldn't submit to IndexNow", "无法提交到 IndexNow"), {
          description: host.message,
          duration: 10_000,
        });
      }
      if (sent > 0)
        toast.success(
          t(`Submitted ${pluralUrls(sent)}`, `已提交 ${sent} 个网址`),
        );
      if (result.skipped.length > 0) {
        toast.warning(
          t(
            `Skipped ${pluralUrls(result.skipped.length)} not on ${setupQuery.data?.domain}`,
            `已跳过不属于 ${setupQuery.data?.domain} 的 ${result.skipped.length} 个网址`,
          ),
        );
      }
      if (failed.length > 0) {
        void queryClient.invalidateQueries({ queryKey: keyFilesQueryKey });
      }
      if (failed.length === 0 && sent > 0) formApi.reset();
    },
  });

  const description = t(
    "Tell Bing about new and updated pages as soon as you publish them, instead of waiting for it to crawl your site. Bing also powers DuckDuckGo and Yahoo results. Google doesn't use IndexNow.",
    "页面发布或更新后，可立即通过 IndexNow 通知 Bing 等搜索引擎。DuckDuckGo 和 Yahoo 的部分搜索结果也来自 Bing。Google 不使用 IndexNow。",
  );

  if (setupQuery.isError) {
    return (
      <Section
        id="indexnow"
        title={t("IndexNow", "IndexNow")}
        description={description}
      >
        <LoadError
          error={setupQuery.error}
          fallback={t("Couldn't load IndexNow.", "无法加载 IndexNow。")}
          onRetry={() => void setupQuery.refetch()}
          retrying={setupQuery.isFetching}
        />
      </Section>
    );
  }
  if (!setupQuery.data) return null;
  const { domain, key } = setupQuery.data;

  return (
    <Section
      id="indexnow"
      title={t("IndexNow", "IndexNow")}
      description={description}
    >
      {!domain ? (
        <Row label={t("Add your website first", "请先添加网站")}>
          <Link
            to="/p/$projectId/settings"
            params={{ projectId }}
            className={btnClass("secondary", "sm")}
          >
            {t("General settings", "常规设置")}
          </Link>
        </Row>
      ) : !key ? (
        <Row
          label={t("Set up IndexNow", "配置 IndexNow")}
          description={t(
            `Creates a key that proves you own ${domain}.`,
            `创建用于验证 ${domain} 所有权的密钥。`,
          )}
        >
          <Btn
            size="sm"
            pending={setUpMutation.isPending}
            onClick={() => setUpMutation.mutate()}
          >
            {t("Set up IndexNow", "配置 IndexNow")}
          </Btn>
        </Row>
      ) : (
        <ol className="o-ws-steps o-ws-indexnow">
          <IndexNowKeyFileStep
            domain={domain}
            indexNowKey={key}
            hosts={keyFilesQuery.data?.hosts}
            isChecking={keyFilesQuery.isFetching}
            onCheck={() => void keyFilesQuery.refetch()}
          />
          <Step
            title={t(
              "Submit pages when you publish or update them",
              "发布或更新页面后提交链接",
            )}
          >
            <p>
              {t(
                "Paste just the pages that changed, not your whole site.",
                "仅粘贴发生变更的页面链接。",
              )}
            </p>
            <form.AppForm>
              <form.Form className="o-ws-indexnow-form">
                <form.Field name="urls">
                  {(field) => {
                    const error = getFieldError(field.state.meta.errors);
                    return (
                      <div className="o-ws-stack">
                        <label htmlFor={urlsId} className="o-ws-faint">
                          {t("URLs, one per line", "每行输入一个网址")}
                        </label>
                        <textarea
                          id={urlsId}
                          data-slot="textarea"
                          className="o-ws-mono"
                          name={field.name}
                          rows={4}
                          value={field.state.value}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          onBlur={field.handleBlur}
                          placeholder={`https://${domain}/new-page`}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={
                            error ? `${urlsId}-error` : undefined
                          }
                        />
                        {error ? (
                          <p
                            id={`${urlsId}-error`}
                            className="o-ws-hint o-ws-error"
                            role="alert"
                          >
                            {error}
                          </p>
                        ) : null}
                      </div>
                    );
                  }}
                </form.Field>
                <form.Subscribe selector={(state) => state.isSubmitting}>
                  {(isSubmitting) => (
                    <Btn
                      type="submit"
                      variant="primary"
                      size="sm"
                      className="o-ws-fit"
                      pending={isSubmitting}
                    >
                      {t("Submit to IndexNow", "提交到 IndexNow")}
                    </Btn>
                  )}
                </form.Subscribe>
              </form.Form>
            </form.AppForm>
            <div className="o-ws-agent-tip">
              <div>
                <p>
                  {t("Or ask your agent: ", "也可以请你的智能体代为处理：")}
                  <span className="o-ws-quote">“{AGENT_PROMPT}”</span>
                </p>
                <p className="o-ws-faint">
                  {t(
                    "If it can edit your site’s code, it can add the key file too.",
                    "如果智能体可以编辑网站代码，也可以请它添加密钥文件。",
                  )}
                </p>
              </div>
              <CopyButton
                value={AGENT_PROMPT}
                successMessage={t("Prompt copied", "已复制提示词")}
                label={t("Copy prompt", "复制提示词")}
                variant="quiet"
                iconOnly
              />
            </div>
          </Step>
        </ol>
      )}
    </Section>
  );
}
