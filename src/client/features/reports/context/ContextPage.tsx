import { useLocale } from "@/client/lib/locale";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { WarningIcon, ArrowClockwiseIcon } from "@phosphor-icons/react";
import {
  ConfirmAction,
  PageFrame,
  PageHead,
  Panel,
  SectionMessage,
  Spinner,
} from "@/client/components/optic";
import { aiVisibilityKey } from "@/client/features/ai-visibility/shared";
import { projectsQueryOptions } from "@/client/features/projects/projectQueries";
import {
  projectContextQueryKey,
  useContextUpdate,
  type ProjectContextData,
} from "@/client/features/projects/project-context/shared";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { getProjectContext } from "@/serverFunctions/projectContext";
import {
  PROJECT_CONTEXT_SECTION_KEYS,
  type ProjectContextUpdate,
} from "@/types/schemas/projectContext";
import {
  BusinessPanel,
  storedBusiness,
  businessFieldLabel,
  type BusinessDrafts,
  type BusinessKey,
} from "./BusinessPanel";
import { CompetitorsPanel, KeyPagesPanel } from "./EntryPanels";
import { CustomSectionsPanel, ResearchLogPanel } from "./NotesPanels";
import { Outline, type OutlineItem } from "./Outline";
import { SaveDock } from "./SaveDock";

const BUSINESS_KEYS: BusinessKey[] = ["brand", ...PROJECT_CONTEXT_SECTION_KEYS];

/**
 * What agents know about the project, as one long form: the business in prose,
 * then the lists agents keep (competitors, key pages, custom sections, the
 * research log). Mount it with `key={projectId}` so no draft carries over to
 * another project.
 */
export function ContextPage({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const contextQuery = useQuery({
    queryKey: projectContextQueryKey(projectId),
    queryFn: () => getProjectContext({ data: { projectId } }),
    // This page exists to inspect what agents just wrote; the app-wide
    // 5-minute staleTime would show pre-SAM-turn memory as current.
    staleTime: 0,
  });
  const context = contextQuery.data;

  let body;
  if (contextQuery.isPending) {
    body = <ContextLoading />;
  } else if (!context) {
    body = (
      <Panel>
        <SectionMessage
          icon={WarningIcon}
          tone="bad"
          title={t("Couldn't load the project context", "无法加载背景资料")}
          actions={
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              disabled={contextQuery.isFetching}
              onClick={() => void contextQuery.refetch()}
            >
              {contextQuery.isFetching ? (
                <Spinner size="xs" />
              ) : (
                <ArrowClockwiseIcon aria-hidden />
              )}
              {t("Try again", "重试")}
            </button>
          }
        >
          {getStandardErrorMessage(
            contextQuery.error,
            t("Something went wrong.", "出现错误，请重试。"),
          )}
        </SectionMessage>
      </Panel>
    );
  }

  return (
    <div className="o-area-reports">
      {context ? (
        <ContextForm projectId={projectId} context={context} />
      ) : (
        <PageFrame head={<Head />}>{body}</PageFrame>
      )}
    </div>
  );
}

function Head() {
  const { t } = useLocale();
  return (
    <PageHead
      title={t("Context", "背景资料")}
      description={t(
        "What your agents know about this project. They read it before they work and add what they learn.",
        "智能体在开始工作前会阅读这些背景资料，并补充新了解到的信息。",
      )}
    />
  );
}

function ContextForm({
  projectId,
  context,
}: {
  projectId: string;
  context: ProjectContextData;
}) {
  const { locale, t } = useLocale();
  const queryClient = useQueryClient();
  const update = useContextUpdate(projectId);
  // Only the fields the user touched are pinned; the rest render straight from
  // the query, so a write from an agent shows up on refetch.
  const [drafts, setDrafts] = useState<BusinessDrafts>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const stored = storedBusiness(context);

  const valueOf = (key: BusinessKey) => drafts[key] ?? stored[key];
  // Content is trimmed server-side, so compare trimmed values; otherwise a
  // stray newline leaves the form permanently unsaved.
  const changed = BUSINESS_KEYS.filter(
    (key) => valueOf(key).trim() !== stored[key],
  );

  const setDraft = (key: BusinessKey, value: string) =>
    setDrafts((current) => {
      // A draft that matches the store is no draft at all: drop it, so an
      // edit typed and then undone doesn't pin the field against agent writes.
      if (value === stored[key]) {
        const { [key]: _dropped, ...rest } = current;
        return rest;
      }
      return { ...current, [key]: value };
    });

  const save = () => {
    if (update.isPending || changed.length === 0) return;
    const brandChanged = changed.includes("brand");
    const ops: ProjectContextUpdate[] = changed.map((key) =>
      key === "brand"
        ? { brandName: valueOf("brand").trim() }
        : { section: key, content: valueOf(key).trim() },
    );
    update.mutate(ops, {
      onSuccess: (next) => {
        // Unpin every draft the save made redundant, so those fields render
        // from the query again (a pinned draft would silently overwrite a
        // later agent write on the next save). Anything typed while the
        // request was in flight still differs and stays pinned.
        const saved = storedBusiness(next);
        setDrafts((current) => {
          const kept: BusinessDrafts = {};
          for (const key of BUSINESS_KEYS) {
            const value = current[key];
            if (value !== undefined && value.trim() !== saved[key]) {
              kept[key] = value;
            }
          }
          return kept;
        });
        if (brandChanged) {
          void queryClient.invalidateQueries({
            queryKey: aiVisibilityKey(projectId),
          });
          void queryClient.invalidateQueries({
            queryKey: projectsQueryOptions().queryKey,
          });
        }
      },
    });
  };

  // Cmd/Ctrl+S saves, from anywhere on the page.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "s" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      saveRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A link to a field (#writing_preferences from the template builder) lands
  // once the fields exist, which is after the router's own hash scroll.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    const el = document.getElementById(decodeURIComponent(hash));
    el?.scrollIntoView({ block: "start" });
    el?.querySelector<HTMLElement>("input, textarea")?.focus({
      preventScroll: true,
    });
  }, []);

  const filled = (key: BusinessKey) =>
    changed.includes(key) ? "unsaved" : stored[key] ? "filled" : "empty";
  const fieldsToRestore = new Intl.ListFormat(locale, {
    type: "conjunction",
  }).format(changed.map((key) => businessFieldLabel(key, t)));
  const outline: OutlineItem[] = [
    {
      anchor: "cx-business",
      label: t("The business", "业务信息"),
      fields: BUSINESS_KEYS.map((key) => ({
        anchor: key,
        label: businessFieldLabel(key, t),
        state: filled(key),
      })),
    },
    {
      anchor: "cx-competitors",
      label: t("Competitors", "竞争对手"),
      count: context.competitors.length,
    },
    {
      anchor: "cx-key-pages",
      label: t("Key pages", "关键页面"),
      count: context.keyPages.length,
    },
    {
      anchor: "cx-custom",
      label: t("Custom sections", "自定义章节"),
      count: context.customSections.length,
    },
    {
      anchor: "cx-log",
      label: t("Research log", "研究记录"),
      count: context.researchLog.length,
    },
  ];

  return (
    <>
      <PageFrame
        head={<Head />}
        dock={
          <SaveDock
            count={changed.length}
            pending={update.isPending}
            onSave={save}
            onDiscard={() => setConfirmDiscard(true)}
          />
        }
      >
        <div className="o-cx">
          <div className="o-cx-main">
            <BusinessPanel
              projectId={projectId}
              context={context}
              drafts={drafts}
              onDraft={setDraft}
            />
            <CompetitorsPanel
              projectId={projectId}
              competitors={context.competitors}
            />
            <KeyPagesPanel projectId={projectId} keyPages={context.keyPages} />
            <CustomSectionsPanel
              projectId={projectId}
              customSections={context.customSections}
            />
            <ResearchLogPanel
              projectId={projectId}
              researchLog={context.researchLog}
            />
          </div>
          <Outline items={outline} />
        </div>
      </PageFrame>
      {confirmDiscard ? (
        <ConfirmAction
          title={t(
            `Discard ${changed.length === 1 ? "this change" : `${changed.length} changes`}?`,
            `放弃这 ${changed.length} 项更改？`,
          )}
          confirmLabel={t("Discard", "放弃")}
          onClose={() => setConfirmDiscard(false)}
          onConfirm={() => {
            setDrafts({});
            setConfirmDiscard(false);
          }}
        >
          {changed.length > 1
            ? t(
                `${fieldsToRestore} go back to what is saved.`,
                `${fieldsToRestore}将恢复为已保存的内容。`,
              )
            : null}
        </ConfirmAction>
      ) : null}
    </>
  );
}

/** The page's shape while the context loads. */
function ContextLoading() {
  return (
    <div className="o-cx" aria-busy>
      <div className="o-cx-main">
        <Panel className="o-cx-panel">
          <header className="o-res-head">
            <span className="o-ghost" style={{ width: 120, height: 12 }} />
          </header>
          <div className="o-cx-fields" aria-hidden>
            {[32, 88, 88, 88].map((height, index) => (
              <div key={index} className="o-fld">
                <span className="o-ghost" style={{ width: 110 }} />
                <span
                  className="o-ghost"
                  style={{ height, marginTop: 14, borderRadius: 9 }}
                />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
