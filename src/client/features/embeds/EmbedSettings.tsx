import { useLocale } from "@/client/lib/locale";
import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyButton, Seg, Switch } from "@/client/components/optic";
import { organizationContextQueryOptions } from "@/client/features/team/organizationQueries";
import {
  LoadError,
  Row,
  Section,
} from "@/client/features/settings/optic/layout";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import { hasOrgPermission } from "@/lib/org-permissions";
import { getEmbedLink, setEmbedLink } from "@/serverFunctions/embeds";
import { EmbedWidget, embedPath } from "@/shared/embeds";

const OVERVIEW = "overview";

// The overview has every widget; the others are one widget each.
const VIEWS: {
  value: string;
  label: string;
  zhLabel: string;
  widget?: EmbedWidget;
}[] = [
  { value: OVERVIEW, label: "Overview", zhLabel: "概览" },
  {
    value: EmbedWidget.Rankings,
    label: "Rank Tracking",
    zhLabel: "排名跟踪",
    widget: EmbedWidget.Rankings,
  },
  {
    value: EmbedWidget.SearchConsole,
    label: "Search Console",
    zhLabel: "Search Console",
    widget: EmbedWidget.SearchConsole,
  },
];

/**
 * The project's embed link: live, read-only views another dashboard can
 * frame. One switch covers the project; the view picker builds each URL.
 * Owners and admins only, like the integrations it publishes.
 */
export function EmbedSettings({ projectId }: { projectId: string }) {
  const org = useQuery(organizationContextQueryOptions());
  if (
    !usesBetterAuthClient() ||
    !org.data ||
    !hasOrgPermission(org.data.role, { integration: ["manage"] })
  )
    return null;
  return <EmbedSettingsCard projectId={projectId} />;
}

function EmbedSettingsCard({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const switchId = useId();
  const [view, setView] = useState(OVERVIEW);
  const queryKey = ["embed-link", projectId];
  const linkQuery = useQuery({
    queryKey,
    queryFn: () => getEmbedLink({ data: { projectId } }),
  });
  const mutation = useMutation({
    mutationFn: (enabled: boolean) =>
      setEmbedLink({ data: { projectId, enabled } }),
    onSuccess: (link) => queryClient.setQueryData(queryKey, link),
  });
  const token = linkQuery.data?.token;
  const widget = VIEWS.find((item) => item.value === view)?.widget;
  const url = token
    ? `${window.location.origin}${embedPath(token, widget)}`
    : null;

  return (
    <Section
      id="embed-links"
      title={t("Embed links", "嵌入链接")}
      description={t(
        "Live, read-only views of this project for any site that can embed a page.",
        "可在其他网站嵌入此项目的实时只读视图。",
      )}
    >
      {linkQuery.isError ? (
        <LoadError
          error={linkQuery.error}
          fallback={t("Couldn't load embed links.", "无法加载嵌入链接。")}
          onRetry={() => void linkQuery.refetch()}
          retrying={linkQuery.isFetching}
        />
      ) : (
        <>
          <Row
            label={t(
              "Show this project in another dashboard",
              "在其他仪表盘中显示此项目",
            )}
            htmlFor={switchId}
            description={
              token
                ? t(
                    "Turning this off stops every embed link in this project.",
                    "关闭后，此项目的所有嵌入链接都会失效。",
                  )
                : t(
                    "Anyone with a link can view it.",
                    "知道链接的任何人都可以查看。",
                  )
            }
          >
            <Switch
              id={switchId}
              checked={mutation.isPending ? mutation.variables : Boolean(token)}
              disabled={!linkQuery.data || mutation.isPending}
              onCheckedChange={(checked) => mutation.mutate(checked)}
            />
          </Row>
          {url ? (
            <Row field label={t("Link", "链接")}>
              <div className="o-ws-embed">
                <Seg
                  label={t("View", "视图")}
                  block
                  value={view}
                  onChange={setView}
                  options={VIEWS.map(({ value, label, zhLabel }) => ({
                    value,
                    label: t(label, zhLabel),
                  }))}
                />
                <div className="o-ws-copy-field">
                  <input
                    readOnly
                    value={url}
                    aria-label={t("Embed link", "嵌入链接")}
                    className="o-input o-ws-mono"
                    onFocus={(event) => event.currentTarget.select()}
                  />
                  <CopyButton
                    value={url}
                    successMessage={t("Link copied", "已复制链接")}
                    label={t("Copy link", "复制链接")}
                    variant="quiet"
                    iconOnly
                  />
                </div>
              </div>
            </Row>
          ) : null}
        </>
      )}
    </Section>
  );
}
