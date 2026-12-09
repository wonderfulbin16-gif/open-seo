import { useLocale } from "@/client/lib/locale";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { TerminalWindowIcon, PlugsIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";
import {
  ConfirmAction,
  DataGrid,
  type GridColumn,
  SectionMessage,
} from "@/client/components/optic";
import { useOrganizations } from "@/client/features/settings/useOrganizations";
import { captureClientEvent } from "@/client/lib/posthog";
import {
  listMcpConnections,
  revokeMcpConnection,
} from "@/serverFunctions/mcp-connections";
import { GhostRows, LoadError, Section } from "./optic/layout";

type McpConnection = Awaited<ReturnType<typeof listMcpConnections>>[number];

export function McpConnectionsSettings() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const [disconnecting, setDisconnecting] = useState<McpConnection | null>(
    null,
  );
  const { hasMultiple: showOrganization, organizationName } =
    useOrganizations();

  const connectionsQuery = useQuery({
    queryKey: ["mcpConnections"],
    queryFn: () => listMcpConnections(),
  });

  const disconnectMutation = useMutation({
    mutationFn: (connection: McpConnection) =>
      revokeMcpConnection({
        data:
          connection.kind === "oauth"
            ? { kind: "oauth", grantId: connection.id }
            : {
                kind: "stripe",
                organizationId: connection.organizationId,
                stripeAccountId: connection.stripeAccountId,
              },
      }),
    onSuccess: (_, connection) => {
      captureClientEvent("mcp:connection_revoked", { kind: connection.kind });
      toast.success(t("Agent disconnected", "已断开智能体连接"));
      setDisconnecting(null);
      void queryClient.invalidateQueries({ queryKey: ["mcpConnections"] });
    },
  });

  const columns: GridColumn<McpConnection>[] = [
    {
      id: "client",
      header: t("Client", "客户端"),
      width: "minmax(180px, 1fr)",
      cell: (connection) => (
        <span className="o-ws-strong">{connection.clientName}</span>
      ),
    },
    ...(showOrganization
      ? [
          {
            id: "organization",
            header: t("Organization", "组织"),
            width: "minmax(140px, 0.8fr)",
            hideBelow: 560,
            cell: (connection: McpConnection) => (
              <span className="o-ws-muted">
                {organizationName(connection.organizationId) ?? "—"}
              </span>
            ),
          },
        ]
      : []),
    {
      id: "connected",
      header: t("Connected", "已连接"),
      width: "120px",
      cell: (connection) => (
        <span className="o-ws-muted">
          {new Date(connection.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <Section
      title={t("Connected agents", "已连接的智能体")}
      count={connectionsQuery.data?.length || undefined}
      description={t(
        "AI clients signed in to OpenSEO with OAuth or added through Stripe Projects.",
        "通过 OAuth 登录 OpenSEO 或通过 Stripe Projects 添加的 AI 客户端。",
      )}
      flush
    >
      {connectionsQuery.isPending ? (
        <GhostRows
          rows={2}
          label={t("Loading connected agents", "正在加载已连接的智能体")}
        />
      ) : connectionsQuery.data === undefined ? (
        <LoadError
          error={connectionsQuery.error}
          fallback={t(
            "We couldn't load your connected agents.",
            "无法加载已连接的智能体。",
          )}
          onRetry={() => void connectionsQuery.refetch()}
          retrying={connectionsQuery.isFetching}
        />
      ) : connectionsQuery.data.length === 0 ? (
        <SectionMessage
          compact
          icon={TerminalWindowIcon}
          title={t("No agents connected yet", "暂无已连接的智能体")}
        >
          {t(
            "Agents you sign in from Agent setup show up here.",
            "在「智能体设置」中登录的智能体会显示在这里。",
          )}
        </SectionMessage>
      ) : (
        <DataGrid
          label={t("Connected agents", "已连接的智能体")}
          columns={columns}
          rows={connectionsQuery.data}
          getRowId={(connection) => connection.id}
          actionsWidth="48px"
          rowActions={(connection) => (
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn o-ws-quiet-danger"
              aria-label={t(
                `Disconnect ${connection.clientName}`,
                `断开与 ${connection.clientName} 的连接`,
              )}
              title={t("Disconnect", "断开连接")}
              onClick={() => setDisconnecting(connection)}
            >
              <PlugsIcon aria-hidden />
            </button>
          )}
        />
      )}

      {disconnecting ? (
        <ConfirmAction
          title={t(
            `Disconnect “${disconnecting.clientName}”?`,
            `断开与“${disconnecting.clientName}”的连接？`,
          )}
          confirmLabel={t("Disconnect", "断开连接")}
          pending={disconnectMutation.isPending}
          onClose={() => setDisconnecting(null)}
          onConfirm={() => disconnectMutation.mutate(disconnecting)}
        >
          {disconnecting.kind === "oauth"
            ? t(
                "It will have to sign in to OpenSEO again.",
                "该客户端需要重新登录 OpenSEO。",
              )
            : t(
                "Stripe can't create new keys, and the keys it created stop working. Run stripe projects add openseo/api to connect again.",
                "Stripe 将无法创建新密钥，已创建的密钥也会失效。可运行 stripe projects add openseo/api 重新连接。",
              )}
        </ConfirmAction>
      ) : null}
    </Section>
  );
}
