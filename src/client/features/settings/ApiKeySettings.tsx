import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRightIcon,
  KeyIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { revalidateLogic } from "@tanstack/react-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  Btn,
  ConfirmAction,
  CopyButton,
  DataGrid,
  GlassDialog,
  type GridColumn,
  SectionMessage,
} from "@/client/components/optic";
import { useAppForm } from "@/client/components/form/useAppForm";
import { useOrganizations } from "@/client/features/settings/useOrganizations";
import { useLocale } from "@/client/lib/locale";
import { captureClientEvent } from "@/client/lib/posthog";
import { authClient } from "@/lib/auth-client";
import { GhostRows, LoadError, Section } from "./optic/layout";

// Better Auth rejects longer names with INVALID_NAME_LENGTH.
const MAX_KEY_NAME_LENGTH = 32;

// Stamped server-side when the key is created (see the /api-key/create hook
// in lib/auth.ts). Older keys were backfilled; only keys whose user had no
// organization at the time have none.
const apiKeyMetadataSchema = z.looseObject({
  organizationId: z.string().optional(),
});

export function ApiKeySettings() {
  const { locale, t } = useLocale();
  const dateLocale = locale === "zh-CN" ? locale : undefined;
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<{
    id: string;
    name: string | null;
  } | null>(null);
  const {
    hasMultiple: showOrganization,
    activeOrganizationName,
    organizationName,
  } = useOrganizations();

  const apiKeysQuery = useQuery({
    queryKey: ["apiKeys"],
    queryFn: async () => {
      const result = await authClient.apiKey.list();
      if (result.error) {
        throw new Error(
          result.error.message ??
            t("Failed to load API keys", "无法加载 API 密钥"),
        );
      }
      return result.data.apiKeys.map((key) => ({
        id: key.id,
        name: key.name,
        start: key.start,
        createdAt: new Date(key.createdAt),
        lastRequest: key.lastRequest ? new Date(key.lastRequest) : null,
        organizationId:
          apiKeyMetadataSchema.safeParse(key.metadata).data?.organizationId ??
          null,
      }));
    },
  });

  const createMutation = useMutation({
    mutationFn: async (keyName: string) => {
      const result = await authClient.apiKey.create({ name: keyName });
      if (result.error || !result.data?.key) {
        throw new Error(
          result.error?.message ??
            t("Failed to create the key", "无法创建密钥"),
        );
      }
      return result.data.key;
    },
    onSuccess: (key) => {
      setCreatedKey(key);
      captureClientEvent("mcp:api_key_created");
      void queryClient.invalidateQueries({ queryKey: ["apiKeys"] });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (keyId: string) => {
      const result = await authClient.apiKey.delete({ keyId });
      if (result.error) {
        throw new Error(
          result.error.message ?? t("Failed to revoke the key", "无法撤销密钥"),
        );
      }
    },
    onSuccess: () => {
      captureClientEvent("mcp:api_key_revoked");
      toast.success(t("API key revoked", "已撤销 API 密钥"));
      setRevoking(null);
      void queryClient.invalidateQueries({ queryKey: ["apiKeys"] });
    },
  });

  const form = useAppForm({
    defaultValues: { name: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z.object({
        name: z.string().trim().min(1, t("Name is required", "请输入名称")),
      }),
    },
    onSubmit: async ({ value }) => {
      await createMutation.mutateAsync(value.name.trim());
    },
  });

  const closeCreateModal = () => {
    setIsCreateOpen(false);
    setCreatedKey(null);
    form.reset();
  };

  type ApiKey = NonNullable<typeof apiKeysQuery.data>[number];
  const columns: GridColumn<ApiKey>[] = [
    {
      id: "name",
      header: t("Name", "名称"),
      width: "minmax(160px, 1fr)",
      cell: (key) => (
        <span className="o-ws-strong">
          {key.name || t("Unnamed key", "未命名密钥")}
        </span>
      ),
    },
    {
      id: "key",
      header: t("Key", "密钥"),
      width: "120px",
      cell: (key) => (
        <span className="o-ws-mono o-ws-muted" data-ph-mask>
          {key.start || "oseo_"}…
        </span>
      ),
    },
    ...(showOrganization
      ? [
          {
            id: "organization",
            header: t("Organization", "组织"),
            width: "minmax(120px, 0.8fr)",
            hideBelow: 640,
            cell: (key: ApiKey) => (
              <span className="o-ws-muted">
                {organizationName(key.organizationId) ?? "—"}
              </span>
            ),
          },
        ]
      : []),
    {
      id: "created",
      header: t("Created", "创建日期"),
      width: "110px",
      hideBelow: 560,
      cell: (key) => (
        <span className="o-ws-muted">
          {key.createdAt.toLocaleDateString(dateLocale)}
        </span>
      ),
    },
    {
      id: "lastUsed",
      header: t("Last used", "上次使用"),
      width: "110px",
      cell: (key) => (
        <span className="o-ws-muted">
          {key.lastRequest
            ? key.lastRequest.toLocaleDateString(dateLocale)
            : t("Never", "从未使用")}
        </span>
      ),
    },
  ];

  return (
    <Section
      title={t("API keys", "API 密钥")}
      count={apiKeysQuery.data?.length || undefined}
      description={
        <>
          {t(
            "For MCP clients where signing in with OAuth doesn’t work, like remote agents such as Hermes. ",
            "适用于无法通过 OAuth 登录的 MCP 客户端，例如 Hermes 等远程代理。",
          )}
          <a
            className="o-ws-link"
            href="https://openseo.so/docs/mcp"
            target="_blank"
            rel="noreferrer"
          >
            {t("Setup guide", "配置指南")}
            <ArrowUpRightIcon aria-hidden />
          </a>
        </>
      }
      actions={
        <Btn
          size="sm"
          icon={<PlusIcon aria-hidden />}
          onClick={() => setIsCreateOpen(true)}
        >
          {t("Create API key", "创建 API 密钥")}
        </Btn>
      }
      flush
    >
      {apiKeysQuery.isPending ? (
        <GhostRows
          rows={2}
          label={t("Loading API keys", "正在加载 API 密钥")}
        />
      ) : apiKeysQuery.data === undefined ? (
        <LoadError
          error={apiKeysQuery.error}
          fallback={t(
            "We couldn't load your API keys.",
            "无法加载你的 API 密钥。",
          )}
          onRetry={() => void apiKeysQuery.refetch()}
          retrying={apiKeysQuery.isFetching}
        />
      ) : apiKeysQuery.data.length === 0 ? (
        <SectionMessage
          compact
          icon={KeyIcon}
          title={t("No API keys yet", "暂无 API 密钥")}
        />
      ) : (
        <DataGrid
          label={t("API keys", "API 密钥")}
          columns={columns}
          rows={apiKeysQuery.data}
          getRowId={(key) => key.id}
          actionsWidth="48px"
          rowActions={(key) => (
            <button
              type="button"
              className="o-btn o-btn-quiet o-sm o-icon-btn o-ws-quiet-danger"
              aria-label={t(
                `Revoke ${key.name || "API key"}`,
                `撤销 ${key.name || "API 密钥"}`,
              )}
              title={t("Revoke", "撤销")}
              onClick={() =>
                setRevoking({ id: key.id, name: key.name ?? null })
              }
            >
              <TrashIcon aria-hidden />
            </button>
          )}
        />
      )}

      {revoking ? (
        <ConfirmAction
          title={t(
            `Revoke “${revoking.name || "Unnamed key"}”?`,
            `撤销“${revoking.name || "未命名密钥"}”？`,
          )}
          confirmLabel={t("Revoke key", "撤销密钥")}
          pending={revokeMutation.isPending}
          onClose={() => setRevoking(null)}
          onConfirm={() => revokeMutation.mutate(revoking.id)}
        >
          {t(
            "Clients using it will stop working.",
            "使用此密钥的客户端将无法继续访问。",
          )}
        </ConfirmAction>
      ) : null}

      {isCreateOpen ? (
        createdKey ? (
          <NewKeyDialog apiKey={createdKey} onClose={closeCreateModal} />
        ) : (
          <GlassDialog
            title={t("Create API key", "创建 API 密钥")}
            description={
              showOrganization
                ? t(
                    `This key works in ${activeOrganizationName}.`,
                    `此密钥适用于 ${activeOrganizationName}。`,
                  )
                : undefined
            }
            onClose={closeCreateModal}
            busy={createMutation.isPending}
            size="sm"
          >
            <form.AppForm>
              <form.Form>
                <form.AppField name="name">
                  {(field) => (
                    <field.TextField
                      label={t("Name", "名称")}
                      placeholder={t(
                        "Claude Code on laptop",
                        "例如：笔记本上的 Claude Code",
                      )}
                      maxLength={MAX_KEY_NAME_LENGTH}
                      required
                      autoFocus
                    />
                  )}
                </form.AppField>
                <div className="o-dialog-actions">
                  <Btn variant="quiet" onClick={closeCreateModal}>
                    {t("Cancel", "取消")}
                  </Btn>
                  <form.Subscribe selector={(state) => state.isSubmitting}>
                    {(isSubmitting) => (
                      <Btn
                        type="submit"
                        variant="primary"
                        pending={isSubmitting}
                      >
                        {t("Create", "创建")}
                      </Btn>
                    )}
                  </form.Subscribe>
                </div>
              </form.Form>
            </form.AppForm>
          </GlassDialog>
        )
      ) : null}
    </Section>
  );
}

function NewKeyDialog({
  apiKey,
  onClose,
}: {
  apiKey: string;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const mcpUrl =
    typeof window === "undefined"
      ? "https://app.openseo.so/mcp"
      : `${window.location.origin}/mcp`;

  return (
    <GlassDialog
      title={t("Copy your new API key", "复制新的 API 密钥")}
      // The key is shown once, so only Done closes the reveal step.
      busy
      onClose={onClose}
      description={
        <>
          {t("It won’t be shown again. Send it as ", "密钥仅显示一次。请使用 ")}
          <code>Authorization: Bearer</code>
          {t(" to ", " 请求头将密钥发送到 ")}
          <code className="o-ws-break">{mcpUrl}</code>
          {t(".", "。")}
        </>
      }
    >
      <div className="o-ws-cmd">
        <pre data-ph-mask>
          <code>{apiKey}</code>
        </pre>
        <CopyButton
          value={apiKey}
          successMessage={t("API key copied", "已复制 API 密钥")}
          label={t("Copy API key", "复制 API 密钥")}
          variant="quiet"
          iconOnly
        />
      </div>
      <div className="o-dialog-actions">
        <Btn variant="primary" onClick={onClose}>
          {t("Done", "完成")}
        </Btn>
      </div>
    </GlassDialog>
  );
}
