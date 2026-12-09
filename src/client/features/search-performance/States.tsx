import { useLocale } from "@/client/lib/locale";
import {
  WarningIcon,
  ArrowClockwiseIcon,
  MagnifyingGlassMinusIcon,
} from "@phosphor-icons/react";
import { cssVars, Spinner } from "@/client/components/optic";
import { getStandardErrorMessage } from "@/client/lib/error-messages";

const ROWS = [58, 44, 66, 38, 52, 62, 46, 56];

/**
 * The first load: every panel keeps its shape, and one line says what is
 * being fetched.
 */
export function LoadingPanels({ isWeb }: { isWeb: boolean }) {
  const { t } = useLocale();
  return (
    <>
      <section
        className="o-panel o-thick o-cast sp-summary"
        aria-busy
        aria-label={t("Loading performance", "正在加载表现数据")}
      >
        <div className="sp-tiles" aria-hidden>
          {(isWeb ? [0, 1, 2, 3] : [0, 1, 2]).map((index) => (
            <div key={index} className="sp-tile sp-tile-ghost">
              <span className="o-ghost" style={{ width: 84, height: 6 }} />
              <span className="o-ghost" style={{ width: 72, height: 16 }} />
              <span className="o-ghost" style={{ width: 44, height: 6 }} />
            </div>
          ))}
        </div>
        <div className="sp-chart-wrap">
          <div className="o-load-line sp-load-inline" role="status">
            <Spinner />
            <span>
              {t(
                "Loading your Search Console data",
                "正在加载 Search Console 数据",
              )}
              <span className="o-sep"> · </span>
              usually a few seconds
            </span>
          </div>
          <span className="o-ghost sp-chart-ghost" />
        </div>
      </section>
      <section className="o-panel o-thick o-cast sp-moved" aria-hidden>
        <header className="o-res-head">
          <span className="o-ghost" style={{ width: 120, height: 10 }} />
        </header>
        <div className="sp-moved-body">
          {[0, 1].map((side) => (
            <div key={side} className="sp-moved-side">
              <span
                className="o-ghost"
                style={{ width: 96, height: 8, margin: "14px 20px 18px" }}
              />
              <div className="o-tbl o-skeleton">
                {ROWS.slice(side, side + 5).map((width, index) => (
                  <div key={index} className="o-row sp-ghost-row">
                    <span className="o-cell">
                      <span
                        className="o-ghost"
                        style={{ width: `${width}%` }}
                      />
                    </span>
                    <span className="o-cell">
                      <span
                        className="o-ghost"
                        style={{ width: 32, marginLeft: "auto" }}
                      />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="o-panel o-thick o-cast" aria-hidden>
        <header className="o-res-head">
          <span className="o-ghost" style={{ width: 280, height: 14 }} />
        </header>
        <div
          className="o-tbl o-skeleton sp-ghost-tbl"
          style={cssVars({ "--cols": "minmax(0, 1fr) repeat(3, 96px)" })}
        >
          {ROWS.map((width, index) => (
            <div key={index} className="o-row">
              <span className="o-cell">
                <span className="o-ghost" style={{ width: `${width}%` }} />
              </span>
              {[0, 1, 2].map((col) => (
                <span key={col} className="o-cell">
                  <span
                    className="o-ghost"
                    style={{
                      width: 40 + ((index + col) % 3) * 8,
                      marginLeft: "auto",
                    }}
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

/** The report failed. With a report still on screen it is a strip above it. */
export function ReportError({
  error,
  retrying,
  onRetry,
  inline,
}: {
  error: unknown;
  retrying: boolean;
  onRetry: () => void;
  inline: boolean;
}) {
  const { t } = useLocale();
  const message = getStandardErrorMessage(
    error,
    t("Search Console didn't respond.", "Search Console 未响应。"),
  );
  const retry = (
    <button
      type="button"
      className="o-btn o-btn-secondary o-sm"
      onClick={onRetry}
      disabled={retrying}
    >
      {retrying ? <Spinner size="xs" /> : <ArrowClockwiseIcon aria-hidden />}
      {t("Try again", "重试")}
    </button>
  );
  if (inline) {
    return (
      <div className="o-panel o-thick o-cast sp-strip-panel" role="alert">
        <div className="o-error-strip">
          <WarningIcon aria-hidden />
          <span>
            {t("Couldn't update the report.", "无法更新报告。")} {message}{" "}
            {t(
              "The numbers below are from before.",
              "下方显示的是之前的数据。",
            )}
          </span>
          {retry}
        </div>
      </div>
    );
  }
  return (
    <section className="o-panel o-thick o-cast" role="alert">
      <div className="o-msg">
        <span className="o-ic o-bad">
          <WarningIcon aria-hidden />
        </span>
        <h3>
          {t(
            "Couldn't load your Search Console data",
            "无法加载 Search Console 数据",
          )}
        </h3>
        <p>{message}</p>
        <div className="o-actions">{retry}</div>
      </div>
    </section>
  );
}

/**
 * Connected, but Search Console has nothing for these dates: one message for
 * the whole report instead of an empty chart, list and table, with the step
 * most likely to bring data back.
 */
export function NoData({
  period,
  filtered,
  onClearFilters,
  onWiden,
}: {
  /** "Nov 1 – Nov 28" */
  period: string;
  filtered: boolean;
  onClearFilters: () => void;
  /** Set when a longer range is available. */
  onWiden?: () => void;
}) {
  const { t } = useLocale();
  return (
    <section className="o-panel o-thick o-cast">
      <div className="o-msg">
        <span className="o-ic">
          <MagnifyingGlassMinusIcon aria-hidden />
        </span>
        <h3>No Search Console data for {period}</h3>
        <p>
          {filtered
            ? t(
                "Nothing matches the filters you chose in these dates.",
                "此期间没有符合所选条件的结果。",
              )
            : t(
                "A new site can take a few days to show up.",
                "新网站的数据可能需要几天才会显示。",
              )}
        </p>
        <div className="o-actions">
          {filtered ? (
            <button
              type="button"
              className="o-btn o-btn-secondary o-sm"
              onClick={onClearFilters}
            >
              {t("Clear filters", "清除筛选")}
            </button>
          ) : null}
          {onWiden ? (
            <button
              type="button"
              className={
                filtered
                  ? "o-btn o-btn-quiet o-sm"
                  : "o-btn o-btn-secondary o-sm"
              }
              onClick={onWiden}
            >
              {t("Show the last 3 months", "显示最近 3 个月")}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
