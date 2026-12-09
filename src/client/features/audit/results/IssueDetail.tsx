import { auditIssueCopy } from "./issueCopy";
import { useLocale } from "@/client/lib/locale";
import { Fragment } from "react";
import {
  WarningIcon,
  ArrowSquareOutIcon,
  TreeStructureIcon,
} from "@phosphor-icons/react";
import {
  CopyButton,
  cssVars,
  fmtInt,
  Spinner,
} from "@/client/components/optic";
import {
  describeIssue,
  displayPath,
  fetchIssueRows,
  useIssuePages,
  type AuditRef,
  type IssueGroup,
} from "@/client/features/audit/results/issueData";
import {
  ISSUE_PROMPT_PAGES,
  isCrawlStop,
  issuePrompt,
} from "@/client/features/audit/results/fixPrompt";
import { CopyPromptButton } from "@/client/features/audit/results/CopyPromptButton";
import { SEVERITY_META, SeverityLabel } from "@/client/features/audit/display";

const URL_PATTERN = /(https?:\/\/[^\s)]+[^\s).,;:])/g;

/** Plain text with its URLs as links. */
export function Linked({ text }: { text: string }) {
  const parts = text.split(URL_PATTERN);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <a
            key={index}
            className="o-link"
            href={part}
            target="_blank"
            rel="noreferrer"
          >
            {part.replace(/^https?:\/\//, "")}
          </a>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export function IssueDetail({
  auditRef,
  group,
  pageCount,
  canonicalHost,
  onShowPage,
}: {
  auditRef: AuditRef;
  group: IssueGroup;
  pageCount: number;
  canonicalHost: string;
  onShowPage: (url: string) => void;
}) {
  const { locale, t } = useLocale();
  const copy = auditIssueCopy(group.issueType, locale) ?? group;
  const query = useIssuePages(auditRef, group.issueType);
  const rows = query.data?.pages.flat() ?? [];
  const share = pageCount > 0 ? Math.min(1, group.count / pageCount) : 0;

  const allRows = async () =>
    rows.length >= group.count
      ? rows
      : await fetchIssueRows(auditRef, group.issueType);

  const buildPrompt = async () =>
    issuePrompt(
      { ...auditRef, canonicalHost, pageCount },
      group,
      rows.length >= group.count
        ? rows
        : await fetchIssueRows(auditRef, group.issueType, ISSUE_PROMPT_PAGES),
    );

  return (
    <article className="o-idetail" aria-labelledby="issue-title">
      <header className="o-idetail-head">
        <div className="o-idetail-meta">
          <SeverityLabel severity={group.severity} />
          <span className="o-tnum">
            {fmtInt(group.count)} of {fmtInt(pageCount)}{" "}
            {pageCount === 1 ? "page" : "pages"}
          </span>
        </div>
        <h3 id="issue-title">{copy.title}</h3>
        {/* A stopped crawl is about the audit, not the site: nothing to hand
            to a coding agent. */}
        {isCrawlStop(group.issueType) ? null : (
          <CopyPromptButton
            className="o-open"
            build={buildPrompt}
            title={t(
              "Copy a prompt for your AI coding agent to fix this issue on every affected page",
              "复制提示词，让 AI 编程助手修复所有受影响页面上的此问题",
            )}
          />
        )}
        <span
          className="o-share"
          aria-hidden
          style={cssVars({
            "--w": `${Math.max(share * 100, 1.5)}%`,
            "--c": SEVERITY_META[group.severity].color,
          })}
        />
      </header>
      {copy.explanation ? (
        <p className="o-explain">{copy.explanation}</p>
      ) : null}
      {copy.howToFix ? (
        <div className="o-fix">
          <b>{t("How to fix", "修复方法")}</b>
          <p>
            <Linked text={copy.howToFix} />
          </p>
        </div>
      ) : null}

      <section className="o-affected" aria-labelledby="affected-title">
        <div className="o-sub-head">
          <h4 className="o-sub-title" id="affected-title">
            {t("Affected pages", "受影响的页面")}
            <span className="o-count o-tnum">{fmtInt(group.count)}</span>
          </h4>
          <CopyButton
            variant="quiet"
            label={t("Copy URLs", "复制网址")}
            successMessage={`Copied ${fmtInt(group.count)} ${group.count === 1 ? "URL" : "URLs"}`}
            loadFailed="Couldn't load the URLs. Try again."
            value={async () =>
              (await allRows()).map((row) => row.pageUrl).join("\n")
            }
          />
        </div>
        {query.isPending ? (
          <AffectedGhost rows={Math.min(group.count, 4)} />
        ) : query.isError && rows.length === 0 ? (
          <div className="o-error-strip o-inline-error" role="alert">
            <WarningIcon aria-hidden />
            <span>
              {t("Couldn't load the affected pages.", "无法加载受影响的页面。")}
            </span>
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              onClick={() => void query.refetch()}
            >
              {t("Try again", "重试")}
            </button>
          </div>
        ) : (
          <ul className="o-urls">
            {rows.map((row) => {
              const detail = describeIssue(
                row.issueType,
                row.detailsJson,
                canonicalHost,
              );
              return (
                <li key={row.id}>
                  <div className="o-url-main">
                    <a
                      href={row.pageUrl}
                      target="_blank"
                      rel="noreferrer"
                      title={row.pageUrl}
                    >
                      <span>{displayPath(row.pageUrl, canonicalHost)}</span>
                      <ArrowSquareOutIcon aria-hidden />
                    </a>
                    {detail ? (
                      <span className="o-url-detail" title={detail}>
                        {detail}
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="o-btn o-btn-quiet o-sm o-icon-btn o-url-act"
                    aria-label={`Every issue on ${displayPath(row.pageUrl, canonicalHost)}`}
                    title={t("Every issue on this page", "此页面的全部问题")}
                    onClick={() => onShowPage(row.pageUrl)}
                  >
                    <TreeStructureIcon aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {query.hasNextPage ? (
          <div className="o-list-more">
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm"
              disabled={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {query.isFetchingNextPage ? <Spinner size="xs" /> : null}
              Show more · {fmtInt(group.count - rows.length)} left
            </button>
          </div>
        ) : null}
      </section>
    </article>
  );
}

function AffectedGhost({ rows }: { rows: number }) {
  const { t } = useLocale();
  return (
    <ul
      className="o-urls"
      aria-busy
      aria-label={t("Loading affected pages", "正在加载受影响的页面")}
    >
      {Array.from({ length: Math.max(rows, 1) }, (_, index) => (
        <li key={index} aria-hidden>
          <div className="o-url-main">
            <span className="o-ghost" style={{ width: `${40 + index * 9}%` }} />
            <span
              className="o-ghost"
              style={{ width: `${62 - index * 7}%`, height: 6, marginTop: 8 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
