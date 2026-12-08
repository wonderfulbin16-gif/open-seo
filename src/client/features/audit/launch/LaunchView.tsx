import { useLocale } from "@/client/lib/locale";
import { useRef } from "react";
import {
  ConfirmAction,
  fmtInt,
  PageFrame,
  PageHead,
  usePageShortcuts,
} from "@/client/components/optic";
import { AuditsPanel } from "@/client/features/audit/launch/AuditsPanel";
import { LaunchBar } from "@/client/features/audit/launch/LaunchBar";
import { useLaunchController } from "@/client/features/audit/launch/useLaunchController";
import { useHostedPlanGate } from "@/client/features/billing/HostedPlanGate";
import { isHostedClientAuthMode } from "@/lib/auth-mode";
import {
  RENDERING_COST_NOTE,
  renderingCostText,
} from "@/shared/audit-rendering";

type LaunchViewProps = {
  projectId: string;
  initialUrl: string;
  onAuditStarted: (auditId: string) => void;
};

/** The Site Audit home: start an audit, and the audits run so far. */
export function LaunchView({
  projectId,
  initialUrl,
  onAuditStarted,
}: LaunchViewProps) {
  const { t } = useLocale();
  // The plan only sets the page limit, so the form stays usable while the
  // plan loads. The server enforces the limit regardless.
  const isFreePlan = useHostedPlanGate() === "free";
  const controller = useLaunchController({
    projectId,
    initialUrl,
    isFreePlan,
    onAuditStarted,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  usePageShortcuts({ "/": () => inputRef.current?.focus() });

  return (
    <div className="o-area-audit">
      <PageFrame
        head={
          <PageHead
            title={t("Site Audit", "网站审计")}
            description={t(
              "Crawl a site for broken pages, weak titles and pages search engines can't index, then fix the worst first.",
              "抓取网站，找出失效页面、质量较差的标题和无法被搜索引擎收录的页面，并优先处理最严重的问题。",
            )}
          />
        }
        band={<LaunchBar controller={controller} inputRef={inputRef} />}
      >
        <AuditsPanel
          projectId={projectId}
          historyQuery={controller.historyQuery}
          onDelete={controller.deleteAudit}
        />
      </PageFrame>
      <LargeCrawlDialog
        pages={controller.largeCrawlPages}
        renderJavaScript={controller.renderJavaScript}
        onConfirm={controller.confirmLargeCrawl}
        onClose={controller.cancelLargeCrawl}
      />
    </div>
  );
}

function LargeCrawlDialog({
  pages,
  renderJavaScript,
  onConfirm,
  onClose,
}: {
  pages: number | null;
  renderJavaScript: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  // Only hosted plans pay for rendering, so only they see a price.
  const priced = renderJavaScript && isHostedClientAuthMode();
  if (pages == null) return null;
  const pageCount = fmtInt(pages);
  return (
    <ConfirmAction
      className="o-area-audit-pop"
      title={
        priced
          ? `Render up to ${pageCount} pages?`
          : `Crawl up to ${pageCount} pages?`
      }
      confirmLabel={t("Start audit", "开始审计")}
      tone="default"
      onClose={onClose}
      onConfirm={onConfirm}
      extra={
        priced ? (
          <p className="o-dialog-body o-dialog-cost">
            {renderingCostText(pages)}
          </p>
        ) : null
      }
    >
      {priced
        ? `${RENDERING_COST_NOTE} Rendered audits can take longer than regular audits.`
        : t(
            "A large audit can take a while. It keeps running if you leave this page.",
            "大型审计可能需要一些时间。离开此页面后，审计会继续运行。",
          )}
    </ConfirmAction>
  );
}
