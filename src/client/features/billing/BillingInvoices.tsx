import { useLocale } from "@/client/lib/locale";
import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { DownloadSimpleIcon, ReceiptIcon } from "@phosphor-icons/react";
import {
  btnClass,
  DataGrid,
  type GridColumn,
  SectionMessage,
  Switch,
} from "@/client/components/optic";
import {
  GhostRows,
  LoadError,
  Row,
} from "@/client/features/settings/optic/layout";
import { billingAccountQueryOptions } from "@/client/features/billing/billingAccountQuery";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { queryClient } from "@/client/tanstack-db";
import {
  listBillingInvoices,
  setInvoiceEmails,
} from "@/serverFunctions/billing";

const dateFormat: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
};

function formatDate(epochMs: number, locale?: string) {
  return new Date(epochMs).toLocaleDateString(locale, dateFormat);
}

function formatAmount(total: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(total);
}

const invoicesQueryOptions = queryOptions({
  queryKey: ["billing", "invoices"],
  queryFn: () => listBillingInvoices(),
});

type Invoice = Awaited<
  ReturnType<typeof listBillingInvoices>
>["invoices"][number];

const INVOICE_STATUS_ZH = new Map([
  ["open", "待付款"],
  ["paid", "已付款"],
  ["uncollectible", "无法收款"],
  ["void", "已作废"],
]);

function columns(
  t: ReturnType<typeof useLocale>["t"],
  dateLocale?: string,
): GridColumn<Invoice>[] {
  return [
    {
      id: "number",
      header: t("Invoice", "发票"),
      width: "minmax(130px, 1fr)",
      cell: (invoice) => (
        <span className="o-ws-strong">{invoice.number ?? "—"}</span>
      ),
    },
    {
      id: "date",
      header: t("Date", "日期"),
      width: "120px",
      cell: (invoice) => (
        <span className="o-ws-muted">
          {formatDate(invoice.createdAt, dateLocale)}
        </span>
      ),
    },
    {
      id: "period",
      header: t("Billing period", "计费周期"),
      width: "minmax(200px, 1.2fr)",
      hideBelow: 700,
      cell: (invoice) => (
        <span className="o-ws-muted">
          {invoice.periodStart !== null && invoice.periodEnd !== null
            ? `${formatDate(invoice.periodStart, dateLocale)} – ${formatDate(invoice.periodEnd, dateLocale)}`
            : "—"}
        </span>
      ),
    },
    {
      id: "amount",
      header: t("Amount", "金额"),
      width: "110px",
      align: "end",
      cell: (invoice) => formatAmount(invoice.total, invoice.currency),
    },
    {
      id: "status",
      header: t("Status", "状态"),
      width: "100px",
      cell: (invoice) => (
        <span
          className="o-ws-status o-ws-cap"
          data-tone={
            invoice.status === "paid"
              ? "ok"
              : invoice.status === "open"
                ? "warn"
                : undefined
          }
        >
          {t(
            invoice.status,
            INVOICE_STATUS_ZH.get(invoice.status) ?? invoice.status,
          )}
        </span>
      ),
    },
  ];
}

/** Invoice emails and the newest invoices, the billing Invoices tab.
 *  Owner-only at the call site, as the server enforces: invoices show the
 *  billing address. */
export function BillingInvoices({
  invoiceEmailsEnabled,
}: {
  invoiceEmailsEnabled: boolean;
}) {
  return (
    <>
      <InvoiceEmailsToggle invoiceEmailsEnabled={invoiceEmailsEnabled} />
      <InvoiceTable />
    </>
  );
}

function InvoiceEmailsToggle({
  invoiceEmailsEnabled,
}: {
  invoiceEmailsEnabled: boolean;
}) {
  const { t } = useLocale();
  const switchId = useId();
  const mutation = useMutation({
    mutationFn: (enabled: boolean) => setInvoiceEmails({ data: { enabled } }),
    // The error shows inline under the switch.
    meta: { errorToast: false },
    onSuccess: (_, enabled) => {
      queryClient.setQueryData(billingAccountQueryOptions().queryKey, (prev) =>
        prev ? { ...prev, invoiceEmailsEnabled: enabled } : prev,
      );
    },
  });

  const checked = mutation.isPending
    ? mutation.variables
    : invoiceEmailsEnabled;

  return (
    <div className="o-ws-invoice-emails">
      <Row
        label={t(
          "Email me a receipt for each invoice",
          "将每张发票的收据发到我的邮箱",
        )}
        htmlFor={switchId}
        description={t(
          "Stripe sends the receipt to the billing email on your account after each payment.",
          "每次付款后，Stripe 会将收据发送到账号的账单邮箱。",
        )}
        error={
          mutation.isError
            ? getStandardErrorMessage(
                mutation.error,
                t(
                  "We couldn't save this setting. Please try again.",
                  "无法保存此设置，请重试。",
                ),
              )
            : undefined
        }
      >
        <Switch
          id={switchId}
          checked={checked}
          disabled={mutation.isPending}
          onCheckedChange={(enabled) => mutation.mutate(enabled)}
        />
      </Row>
    </div>
  );
}

function InvoiceTable() {
  const { locale, t } = useLocale();
  const invoicesQuery = useQuery(invoicesQueryOptions);

  if (invoicesQuery.isPending) {
    return <GhostRows rows={3} label={t("Loading invoices", "正在加载发票")} />;
  }

  if (invoicesQuery.isError) {
    return (
      <LoadError
        error={invoicesQuery.error}
        fallback={t(
          "We couldn't load your invoices. Please try again.",
          "无法加载发票，请重试。",
        )}
        onRetry={() => void invoicesQuery.refetch()}
        retrying={invoicesQuery.isFetching}
      />
    );
  }

  const { invoices, hasMore } = invoicesQuery.data;

  if (invoices.length === 0) {
    return (
      <SectionMessage
        compact
        icon={ReceiptIcon}
        title={t("No invoices yet", "暂无发票")}
      >
        {t(
          "Invoices for your plan and credit purchases show up here.",
          "套餐和积分购买的发票会显示在这里。",
        )}
      </SectionMessage>
    );
  }

  return (
    <>
      <DataGrid
        label={t("Invoices", "发票")}
        columns={columns(t, locale === "zh-CN" ? locale : undefined)}
        rows={invoices}
        getRowId={(invoice) => invoice.id}
        actionsWidth="84px"
        actionsVisible
        rowActions={(invoice) =>
          invoice.pdfUrl ? (
            <a
              href={invoice.pdfUrl}
              target="_blank"
              rel="noreferrer"
              className={btnClass("quiet", "sm")}
              aria-label={t(
                `Download ${invoice.number ?? "invoice"} PDF`,
                `下载${invoice.number ? ` ${invoice.number} ` : ""}发票 PDF`,
              )}
            >
              <DownloadSimpleIcon aria-hidden />
              PDF
            </a>
          ) : null
        }
      />
      {hasMore ? (
        <p className="o-ws-table-foot">
          {t(
            "Showing your newest invoices. Find older invoices under Manage subscription.",
            "当前显示最新发票。可在「管理订阅」中查看更早的发票。",
          )}
        </p>
      ) : null}
    </>
  );
}
