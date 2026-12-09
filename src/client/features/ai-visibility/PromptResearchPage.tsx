import { useLocale } from "@/client/lib/locale";
import { useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  CaretRightIcon,
  InfoIcon,
  MagnifyingGlassIcon,
  BinocularsIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  PageFrame,
  PageHead,
  Panel,
  SectionMessage,
  usePageShortcuts,
} from "@/client/components/optic";
import { EditResearchKeywordsButton } from "./EditResearchKeywords";
import { PromptResearchKeyword } from "./PromptResearchKeyword";
import {
  AiLoadFailed,
  AiQueryError,
  aiResearchKeywordsQueryOptions,
  useAiVisibilityTracker,
} from "./shared";

const DESCRIPTION =
  "Find the questions people ask AI about your market, and the sites the answers cite.";

/**
 * Prompt Research: pick a keyword (yours, or one typed in the bar) to see the
 * questions people ask AI about it, then track the ones worth watching.
 */
export function PromptResearchPage({
  projectId,
  keyword,
}: {
  projectId: string;
  keyword: string | undefined;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const trackerQuery = useAiVisibilityTracker(projectId);
  const state = trackerQuery.data;
  const inputRef = useRef<HTMLInputElement>(null);
  usePageShortcuts({ "/": () => inputRef.current?.focus() });

  const head = keyword ? (
    <PageHead
      title={t("Prompt Research", "提示词研究")}
      tabs={
        <span className="o-chip av-kw-chip">
          <span className="av-kw-chip-text" title={keyword}>
            {keyword}
          </span>
          <button
            type="button"
            className="o-x"
            aria-label={t(
              "Close this keyword and show all keywords",
              "关闭此关键词并显示全部关键词",
            )}
            onClick={() =>
              void navigate({
                to: "/p/$projectId/ai-visibility/research",
                params: { projectId },
              })
            }
          >
            <XIcon aria-hidden />
          </button>
        </span>
      }
    />
  ) : (
    <PageHead
      title={t("Prompt Research", "提示词研究")}
      description={t(
        DESCRIPTION,
        "查找人们会向 AI 提出的行业问题，以及回答引用的网站。",
      )}
    />
  );
  const band = state?.configured ? (
    <KeywordSearch
      key={`search:${keyword ?? ""}`}
      projectId={projectId}
      keyword={keyword}
      inputRef={inputRef}
    />
  ) : null;

  if (trackerQuery.isError)
    return (
      <PageFrame head={head}>
        <Panel>
          <AiLoadFailed
            title={t("Prompt Research didn't load", "无法加载提示词研究")}
            error={trackerQuery.error}
            retry={() => void trackerQuery.refetch()}
            retrying={trackerQuery.isFetching}
          />
        </Panel>
      </PageFrame>
    );
  if (!state)
    return (
      <PageFrame head={head}>
        <KeywordListGhost />
      </PageFrame>
    );
  if (!state.configured)
    return (
      <PageFrame head={head}>
        <Panel>
          <SectionMessage
            icon={BinocularsIcon}
            title={t(
              "Prompt research starts with a tracker",
              "请先设置跟踪器，再研究提示词",
            )}
            actions={
              <Link
                to="/p/$projectId/ai-visibility"
                params={{ projectId }}
                className="o-btn o-btn-primary"
              >
                {t("Set up prompt tracking", "设置提示词跟踪")}
              </Link>
            }
          />
        </Panel>
      </PageFrame>
    );
  if (keyword)
    return (
      <PromptResearchKeyword
        key={keyword}
        projectId={projectId}
        state={state}
        keyword={keyword}
        head={head}
        band={band}
      />
    );
  return (
    <PageFrame head={head} band={band}>
      <KeywordList projectId={projectId} />
    </PageFrame>
  );
}

/** Keywords worth researching: your tracked topics and the ones you saved. */
function KeywordList({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  const query = useQuery(aiResearchKeywordsQueryOptions(projectId));
  const data = query.data;
  let body: ReactNode;
  if (query.isPending) body = <TileGhosts />;
  else if (query.isError)
    body = (
      <div className="av-gap-top">
        <AiQueryError
          error={query.error}
          retry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  else if (!query.data.keywords.length)
    body = (
      <p className="av-tiles-empty">
        {t(
          "Add topics to your tracker or keywords here, or search a keyword above.",
          "可向跟踪器添加主题，也可在这里添加关键词或在上方搜索关键词。",
        )}
      </p>
    );
  else
    body = (
      <ul className="o-tiles av-tiles">
        {query.data.keywords.map((keyword) => (
          <li key={keyword}>
            <Link
              to="/p/$projectId/ai-visibility/research"
              params={{ projectId }}
              search={{ q: keyword }}
              className="o-tile"
            >
              <MagnifyingGlassIcon aria-hidden />
              <span className="o-tile-main">
                <b>{keyword}</b>
              </span>
              {query.data.trackedTopics.includes(keyword) ? (
                <span className="o-note">
                  {t("Tracked topic", "已跟踪的主题")}
                </span>
              ) : null}
              <CaretRightIcon className="o-chev" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    );
  return (
    <Panel className="av-kw-panel" labelledBy="av-kw-title">
      <div className="o-sub-head">
        <h2 className="o-sub-title" id="av-kw-title">
          {t("Your keywords", "你的关键词")}
          {data ? <span className="o-hint">{data.keywords.length}</span> : null}
        </h2>
        {data ? (
          <EditResearchKeywordsButton
            projectId={projectId}
            saved={data.keywords.filter(
              (keyword) => !data.trackedTopics.includes(keyword),
            )}
          />
        ) : null}
      </div>
      {body}
    </Panel>
  );
}

function TileGhosts() {
  return (
    <ul className="o-tiles av-tiles" aria-hidden>
      {[38, 30, 44, 26].map((width, index) => (
        <li key={index} className="o-tile">
          <span className="o-ghost" style={{ width: `${width}%` }} />
        </li>
      ))}
    </ul>
  );
}

function KeywordListGhost() {
  return (
    <Panel className="av-kw-panel">
      <div className="o-sub-head">
        <span className="o-ghost" style={{ width: 120 }} />
      </div>
      <TileGhosts />
    </Panel>
  );
}

/** The search bar: one keyword, researched on submit. */
function KeywordSearch({
  projectId,
  keyword,
  inputRef,
}: {
  projectId: string;
  keyword: string | undefined;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(keyword ?? "");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      noValidate
      role="search"
      aria-label={t("Prompt research", "提示词研究")}
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.trim()) {
          setError(t("Enter a keyword.", "请输入关键词。"));
          return;
        }
        void navigate({
          to: "/p/$projectId/ai-visibility/research",
          params: { projectId },
          search: { q: draft.trim() },
        });
      }}
    >
      <div
        className="o-search o-lens o-thick o-cast av-search-bar"
        data-glass="search"
        data-invalid={error ? "" : undefined}
      >
        <label className="o-q">
          <MagnifyingGlassIcon aria-hidden />
          <input
            ref={inputRef}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              setError(null);
            }}
            placeholder={t(
              "Enter a keyword, like payroll software",
              "输入关键词，例如工资管理软件",
            )}
            aria-label={t("Keyword", "关键词")}
            aria-invalid={error ? true : undefined}
            aria-describedby={
              error ? "ai-keyword-research-error" : "ai-keyword-research-cost"
            }
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div className="o-search-tools">
          <button type="submit" className="o-btn o-btn-primary">
            {t("Research", "研究")}
          </button>
        </div>
      </div>
      {error ? (
        <p
          id="ai-keyword-research-error"
          role="alert"
          className="o-search-note o-bad"
        >
          <InfoIcon aria-hidden />
          {error}
        </p>
      ) : (
        <p id="ai-keyword-research-cost" className="o-search-note">
          <InfoIcon aria-hidden />
          {t(
            "About $0.25 in credits per keyword.",
            "每个关键词大约消耗相当于 0.25 美元的积分。",
          )}
        </p>
      )}
    </form>
  );
}
