import { useLocale } from "@/client/lib/locale";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Btn } from "@/client/components/optic";
import {
  AutoReloadNotice,
  UpdateCardButton,
} from "@/client/features/billing/AutoReloadNotice";
import { BillingRow } from "@/client/features/billing/BillingRow";
import { billingAccountQueryOptions } from "@/client/features/billing/billingAccountQuery";
import { parseUsdAmount } from "@/client/features/billing/HostedBillingContentUtils";
import { useCreditBalance } from "@/client/features/billing/useCreditBalance";
import {
  getErrorCode,
  getStandardErrorMessage,
} from "@/client/lib/error-messages";
import { queryClient } from "@/client/tanstack-db";
import { setAutoReload } from "@/serverFunctions/billing";
import {
  AUTO_RELOAD_DEFAULTS,
  AUTO_RELOAD_MAX_MONTHLY_USD,
  AUTO_RELOAD_THRESHOLD_USD,
  isAutoReloadBudgetSpent,
  TOP_UP_MAX_USD,
  TOP_UP_MIN_USD,
  type AutoReloadSettings as AutoReloadValues,
} from "@/shared/billing";

type AutoReload = NonNullable<
  ReturnType<typeof useCreditBalance>["autoReload"]
>;

/**
 * The auto-reload row of the billing summary. Collapsed, it says what is set
 * and offers Turn on or Edit; the amounts open only when asked for. Turning
 * on can charge the first reload right away (the server buys it before
 * enabling); the button says so. A failed reload or a spent budget shows a
 * notice even while collapsed, the latter with a one-click raise.
 * Owner-only at the call site, as the server enforces.
 */
export function AutoReloadSettings() {
  const { t } = useLocale();
  const {
    topUpRemaining,
    refillDate,
    autoReload: saved,
    autoReloadState,
    autoReloadPrimesOnEnable: chargesNow,
  } = useCreditBalance();
  // The saved control while it is on; null when off or never set up.
  const on = saved?.enabled ? saved : null;

  const savedFields = () => ({
    amountUsd: String(saved?.amountUsd ?? AUTO_RELOAD_DEFAULTS.amountUsd),
    monthlyLimitUsd: String(
      saved?.monthlyLimitUsd ?? AUTO_RELOAD_DEFAULTS.monthlyLimitUsd,
    ),
  });
  const [editing, setEditing] = useState(false);
  const [fields, setFields] =
    useState<Record<keyof AutoReloadValues, string>>(savedFields);

  const amount = parseUsdAmount(fields.amountUsd, {
    fallback: saved?.amountUsd ?? AUTO_RELOAD_DEFAULTS.amountUsd,
  });
  const budget = parseUsdAmount(fields.monthlyLimitUsd, {
    min: amount.parsed,
    max: AUTO_RELOAD_MAX_MONTHLY_USD,
    fallback: saved?.monthlyLimitUsd ?? AUTO_RELOAD_DEFAULTS.monthlyLimitUsd,
  });
  const values: AutoReloadValues = {
    amountUsd: amount.parsed,
    monthlyLimitUsd: budget.parsed,
  };
  const isValid = amount.isValid && budget.isValid;
  const isDirty =
    !on ||
    on.amountUsd !== values.amountUsd ||
    on.monthlyLimitUsd !== values.monthlyLimitUsd;
  // The server decides whether saving buys the first reload now (also the
  // retry after a failed one), and the page shows that same decision.
  const budgetUnderSpend = isBudgetUnderSpend(saved, values.monthlyLimitUsd);
  const canSubmit = isValid && !budgetUnderSpend;
  const hint = hintCopy({
    saved,
    on,
    values,
    isValid,
    chargesNow,
    topUpRemaining,
    t,
  });

  const mutation = useMutation({
    mutationFn: (
      input: { enabled: false } | ({ enabled: true } & AutoReloadValues),
    ) => setAutoReload({ data: input }),
    // Errors show inline, with the portal when the card is the problem.
    meta: { errorToast: false },
    onSuccess: (_, input) => {
      void queryClient.invalidateQueries({
        queryKey: billingAccountQueryOptions().queryKey,
      });
      setEditing(false);
      toast.success(
        input.enabled
          ? t("Auto-reload is on", "已启用自动充值")
          : t("Auto-reload is off", "已关闭自动充值"),
      );
    },
  });
  const saving = mutation.isPending && Boolean(mutation.variables?.enabled);
  const turningOff = mutation.isPending && !saving;

  const save = (next: AutoReloadValues) => {
    setFields({
      amountUsd: String(next.amountUsd),
      monthlyLimitUsd: String(next.monthlyLimitUsd),
    });
    mutation.mutate({ enabled: true, ...next });
  };

  const openForm = () => {
    setFields(savedFields());
    mutation.reset();
    setEditing(true);
  };

  const saveLabel = chargesNow
    ? t(
        `${on ? "Retry" : "Turn on"} and buy $${values.amountUsd} now`,
        `${on ? "重试" : "启用"}并立即购买 $${values.amountUsd} 的积分`,
      )
    : on
      ? t("Save", "保存")
      : t("Turn on auto-reload", "启用自动充值");

  const notice = saved ? (
    <AutoReloadNotice
      saved={saved}
      state={autoReloadState}
      canRetry={chargesNow}
      resetDate={refillDate}
      // The raise is the plain save; when saving would charge the card,
      // the form's button says so and is the way to do it.
      onRaise={
        on && !chargesNow
          ? (monthlyLimitUsd) =>
              save({ amountUsd: on.amountUsd, monthlyLimitUsd })
          : undefined
      }
      pending={mutation.isPending}
    />
  ) : null;

  return (
    <BillingRow
      label={t("Auto-reload", "自动充值")}
      summary={
        on ? (
          <>
            <span className="font-medium text-foreground">
              {t("On", "已启用")}
            </span>
            {t(" · Adds $", " · 每次充值 $")}
            {on.amountUsd}
            {t(" when top-ups drop to $", " ，在充值积分降至 $")}
            {AUTO_RELOAD_THRESHOLD_USD} &middot; ${on.spentUsd.toFixed(2)}
            {t(" of $", " / $")}
            {on.monthlyLimitUsd}
            {t(" monthly budget used", " 每月已用预算")}
            {refillDate
              ? t(`, resets ${refillDate}`, `，${refillDate}重置`)
              : ""}
          </>
        ) : (
          <>
            {t(
              `Off · Buy more automatically when top-ups drop to $${AUTO_RELOAD_THRESHOLD_USD}`,
              `已关闭 · 充值积分降至 $${AUTO_RELOAD_THRESHOLD_USD} 时自动购买`,
            )}
          </>
        )
      }
      action={
        editing ? null : (
          <Btn size="sm" onClick={openForm}>
            {!on
              ? t("Turn on", "启用")
              : chargesNow
                ? t("Retry", "重试")
                : t("Edit", "编辑")}
          </Btn>
        )
      }
    >
      {notice}
      {editing ? (
        <div className="o-ws-reload-form">
          <div className="o-ws-two">
            <AmountField
              id="auto-reload-amount"
              label={t("Add each time", "每次充值金额")}
              value={fields.amountUsd}
              error={
                amount.isValid
                  ? undefined
                  : t(
                      `Enter between $${TOP_UP_MIN_USD}–$${TOP_UP_MAX_USD}.`,
                      `请输入 $${TOP_UP_MIN_USD} 到 $${TOP_UP_MAX_USD} 之间的金额。`,
                    )
              }
              onChange={(value) =>
                setFields((prev) => ({ ...prev, amountUsd: value }))
              }
            />
            <AmountField
              id="auto-reload-budget"
              label={t("Monthly budget", "每月预算")}
              value={fields.monthlyLimitUsd}
              error={
                budget.isValid
                  ? undefined
                  : t(
                      `Enter between $${amount.parsed}–$${AUTO_RELOAD_MAX_MONTHLY_USD}.`,
                      `请输入 $${amount.parsed} 到 $${AUTO_RELOAD_MAX_MONTHLY_USD} 之间的金额。`,
                    )
              }
              onChange={(value) =>
                setFields((prev) => ({ ...prev, monthlyLimitUsd: value }))
              }
            />
          </div>
          <p className="o-ws-faint">
            {t(
              "The budget caps what you spend on top-up credits each month, including ones you buy yourself.",
              "预算限制每月用于充值积分的金额，也包括你手动购买的积分。",
            )}
          </p>

          {hint ? <p className="o-ws-warn-line">{hint}</p> : null}

          <div className="o-ws-reload-actions">
            <Btn
              variant="primary"
              size="sm"
              pending={saving}
              disabled={mutation.isPending || !canSubmit}
              onClick={() =>
                // Nothing to change and nothing to retry: just close.
                isDirty || chargesNow ? save(values) : setEditing(false)
              }
            >
              {saveLabel}
            </Btn>
            <Btn
              variant="quiet"
              size="sm"
              disabled={mutation.isPending}
              onClick={() => setEditing(false)}
            >
              {t("Cancel", "取消")}
            </Btn>
            {on ? (
              <Btn
                variant="quiet"
                size="sm"
                className="o-ws-push"
                pending={turningOff}
                disabled={mutation.isPending}
                onClick={() => mutation.mutate({ enabled: false })}
              >
                {t("Turn off auto-reload", "关闭自动充值")}
              </Btn>
            ) : null}
          </div>

          {mutation.isError ? (
            <div className="o-ws-note o-ws-note-bad" role="alert">
              <div className="o-ws-note-text">
                {getStandardErrorMessage(
                  mutation.error,
                  t(
                    "We couldn't save auto-reload. Please try again.",
                    "无法保存自动充值设置，请重试。",
                  ),
                )}
              </div>
              {getErrorCode(mutation.error) === "PAYMENT_METHOD_REQUIRED" ? (
                <div className="o-ws-note-action">
                  <UpdateCardButton />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </BillingRow>
  );
}

// Autumn keeps the cycle's top-up spend while auto-reload is off, so a
// budget the spend already reaches pauses the credits at once, and a turn-on
// that buys now would buy credits that cannot be used. The server refuses
// it; the page says so first.
function isBudgetUnderSpend(saved: AutoReload | null, monthlyLimitUsd: number) {
  return (
    saved !== null &&
    saved.spentUsd > 0 &&
    isAutoReloadBudgetSpent(saved.spentUsd, monthlyLimitUsd)
  );
}

/** The amber line under the fields: a budget the spend has reached (unless
 *  the notice above already says it), else what saving charges now. */
function hintCopy({
  saved,
  on,
  values,
  isValid,
  chargesNow,
  topUpRemaining,
  t,
}: {
  saved: AutoReload | null;
  on: AutoReload | null;
  values: AutoReloadValues;
  isValid: boolean;
  chargesNow: boolean;
  topUpRemaining: number;
  t: ReturnType<typeof useLocale>["t"];
}) {
  if (
    saved &&
    isBudgetUnderSpend(saved, values.monthlyLimitUsd) &&
    (!on || values.monthlyLimitUsd !== on.monthlyLimitUsd)
  ) {
    const spent = saved.spentUsd.toFixed(2);
    const minimum = Math.ceil(saved.spentUsd + AUTO_RELOAD_THRESHOLD_USD);
    return t(
      `You've already spent $${spent} on top-up credits this month. Set a budget of at least $${minimum} to keep going.`,
      `本月已花费 $${spent} 购买充值积分。请将预算提高到至少 $${minimum} 后继续。`,
    );
  }
  if (!chargesNow || !isValid) return null;
  if (on) {
    return t(
      `Retrying charges your card $${values.amountUsd} now.`,
      `重试将立即从你的付款卡扣款 $${values.amountUsd}。`,
    );
  }
  if (topUpRemaining > 0) {
    return t(
      `Your top-up credits are already at $${topUpRemaining.toFixed(2)}, so turning this on buys $${values.amountUsd} now.`,
      `充值积分现为 $${topUpRemaining.toFixed(2)}，启用后将立即购买 $${values.amountUsd} 的积分。`,
    );
  }
  return t(
    `You have no top-up credits yet, so turning this on buys $${values.amountUsd} now. They're used after your monthly credits run out.`,
    `目前没有充值积分，启用后将立即购买 $${values.amountUsd} 的积分。本月积分用完后才会扣除充值积分。`,
  );
}

function AmountField({
  id,
  label,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div className="o-ws-stack">
      <label htmlFor={id} className="o-ws-faint">
        {label}
      </label>
      <span
        className="o-ws-money"
        data-invalid={error !== undefined ? "" : undefined}
      >
        <span aria-hidden>$</span>
        <input
          id={id}
          type="number"
          step={1}
          inputMode="numeric"
          aria-invalid={error !== undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </span>
      {error ? (
        <p id={`${id}-error`} className="o-ws-hint o-ws-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
