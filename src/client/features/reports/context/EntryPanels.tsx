import { useLocale } from "@/client/lib/locale";
import { useId, useState } from "react";
import { FileTextIcon, SwordIcon } from "@phosphor-icons/react";
import { Seg, Favicon } from "@/client/components/optic";
import {
  useContextUpdate,
  type ContextCompetitor,
  type ContextKeyPage,
} from "@/client/features/projects/project-context/shared";
import {
  KEY_PAGE_ROLES,
  type KeyPageRole,
  type ProjectContextUpdate,
} from "@/types/schemas/projectContext";
import { Field, TextInput } from "../fields";
import { EntryPanel, FormActions } from "./EntryPanel";
import { provenance } from "./provenance";

// ─────────────────────────────── Competitors

type CompetitorDraft = { domain: string; name: string; notes: string };

export function CompetitorsPanel({
  projectId,
  competitors,
}: {
  projectId: string;
  competitors: ContextCompetitor[];
}) {
  const { locale, t } = useLocale();
  const update = useContextUpdate(projectId);

  const save = (
    previousDomain: string | null,
    draft: CompetitorDraft,
    close: () => void,
  ) => {
    const ops: ProjectContextUpdate[] = [];
    if (previousDomain && previousDomain !== draft.domain.trim()) {
      ops.push({ removeCompetitors: [previousDomain] });
    }
    // Blank values clear stored fields. Omission would preserve agent writes.
    ops.push({
      addCompetitors: [
        {
          domain: draft.domain.trim(),
          name: draft.name.trim(),
          notes: draft.notes.trim(),
        },
      ],
    });
    update.mutate(ops, { onSuccess: close });
  };

  return (
    <EntryPanel
      anchor="cx-competitors"
      title={t("Competitors", "竞争对手")}
      addLabel={t("Add competitor", "添加竞争对手")}
      emptyIcon={SwordIcon}
      emptyTitle={t("No competitors yet", "暂无竞争对手")}
      emptyText={t(
        "Add the sites you compete with, or ask your agent to find them from your rankings.",
        "添加与你竞争的网站，或请智能体根据排名找出竞争对手。",
      )}
      items={competitors}
      getId={(item) => item.id}
      getLabel={(item) => item.domain}
      pending={update.isPending}
      onRemove={(item) => update.mutate([{ removeCompetitors: [item.domain] }])}
      renderItem={(item) => (
        <div className="o-cx-entry">
          <Favicon domain={item.domain} />
          <div className="o-cx-entry-main">
            <p className="o-cx-entry-title">
              <b>{item.domain}</b>
              {item.name ? <span>{item.name}</span> : null}
            </p>
            {item.notes ? <p className="o-cx-text">{item.notes}</p> : null}
            <p className="o-cx-by">
              {provenance(item.updatedBy, locale, item.updatedAt)}
            </p>
          </div>
        </div>
      )}
      renderForm={(item, close) => (
        <CompetitorForm
          initial={item}
          pending={update.isPending}
          onCancel={close}
          onSave={(draft) => save(item?.domain ?? null, draft, close)}
        />
      )}
    />
  );
}

function CompetitorForm({
  initial,
  pending,
  onCancel,
  onSave,
}: {
  initial?: ContextCompetitor;
  pending: boolean;
  onCancel: () => void;
  onSave: (draft: CompetitorDraft) => void;
}) {
  const { t } = useLocale();
  const id = useId();
  const [draft, setDraft] = useState<CompetitorDraft>({
    domain: initial?.domain ?? "",
    name: initial?.name ?? "",
    notes: initial?.notes ?? "",
  });

  return (
    <form
      className="o-cx-form"
      aria-label={
        initial
          ? `Edit ${initial.domain}`
          : t("Add a competitor", "添加竞争对手")
      }
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.domain.trim() || pending) return;
        onSave(draft);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
    >
      <div className="o-cx-form-grid">
        <Field id={`${id}-domain`} label={t("Domain", "域名")}>
          <TextInput
            id={`${id}-domain`}
            autoFocus
            value={draft.domain}
            onChange={(event) =>
              setDraft({ ...draft, domain: event.target.value })
            }
            placeholder="competitor.com"
            maxLength={255}
          />
        </Field>
        <Field id={`${id}-name`} label={t("Name", "名称")} meta="Optional">
          <TextInput
            id={`${id}-name`}
            value={draft.name}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
            placeholder={t("Competitor Inc.", "示例竞争对手")}
            maxLength={120}
          />
        </Field>
      </div>
      <Field
        id={`${id}-notes`}
        label={t("Why they matter", "为何重要")}
        meta="Optional"
      >
        <TextInput
          id={`${id}-notes`}
          value={draft.notes}
          onChange={(event) =>
            setDraft({ ...draft, notes: event.target.value })
          }
          placeholder={t(
            "e.g. Wins every comparison keyword",
            "例如：在对比类关键词上排名靠前",
          )}
          maxLength={500}
        />
      </Field>
      <FormActions
        pending={pending}
        disabled={!draft.domain.trim()}
        onCancel={onCancel}
      />
    </form>
  );
}

// ─────────────────────────────── Key pages

const ROLE_LABELS: Record<KeyPageRole, string> = {
  money: "Money page",
  hub: "Hub page",
  spoke: "Supporting page",
  other: "Other",
};

const ROLE_LABELS_ZH: Record<KeyPageRole, string> = {
  money: "转化页面",
  hub: "主题中心页",
  spoke: "支撑页面",
  other: "其他",
};

type KeyPageDraft = {
  url: string;
  role: KeyPageRole;
  topic: string;
  notes: string;
};

export function KeyPagesPanel({
  projectId,
  keyPages,
}: {
  projectId: string;
  keyPages: ContextKeyPage[];
}) {
  const { locale, t } = useLocale();
  const update = useContextUpdate(projectId);

  const save = (
    previousUrl: string | null,
    draft: KeyPageDraft,
    close: () => void,
  ) => {
    const ops: ProjectContextUpdate[] = [];
    if (previousUrl && previousUrl !== draft.url.trim()) {
      ops.push({ removeKeyPages: [previousUrl] });
    }
    // Blank values clear stored fields. Omission would preserve agent writes.
    ops.push({
      addKeyPages: [
        {
          url: draft.url.trim(),
          role: draft.role,
          topic: draft.topic.trim(),
          notes: draft.notes.trim(),
        },
      ],
    });
    update.mutate(ops, { onSuccess: close });
  };

  return (
    <EntryPanel
      anchor="cx-key-pages"
      title={t("Key pages", "关键页面")}
      addLabel={t("Add page", "添加页面")}
      emptyIcon={FileTextIcon}
      emptyTitle={t("No key pages yet", "暂无关键页面")}
      emptyText={t(
        "Add the handful that has to rank, or let an agent propose them from your last site audit.",
        "添加需要提高排名的关键页面，也可以请智能体根据最近的网站审计推荐。",
      )}
      items={keyPages}
      getId={(item) => item.id}
      getLabel={(item) => item.url}
      pending={update.isPending}
      onRemove={(item) => update.mutate([{ removeKeyPages: [item.url] }])}
      renderItem={(item) => (
        <div className="o-cx-entry">
          <div className="o-cx-entry-main">
            <p className="o-cx-entry-title">
              <b className="o-cx-url" title={item.url}>
                {item.url.replace(/^https?:\/\//, "")}
              </b>
              <span className="o-cx-role" data-role={item.role}>
                {t(ROLE_LABELS[item.role], ROLE_LABELS_ZH[item.role])}
              </span>
            </p>
            {item.topic ? (
              <p className="o-cx-text">
                <span className="o-cx-k">{t("Target", "目标")}</span>{" "}
                {item.topic}
              </p>
            ) : null}
            {item.notes ? <p className="o-cx-text">{item.notes}</p> : null}
            <p className="o-cx-by">
              {provenance(item.updatedBy, locale, item.updatedAt)}
            </p>
          </div>
        </div>
      )}
      renderForm={(item, close) => (
        <KeyPageForm
          initial={item}
          pending={update.isPending}
          onCancel={close}
          onSave={(draft) => save(item?.url ?? null, draft, close)}
        />
      )}
    />
  );
}

function KeyPageForm({
  initial,
  pending,
  onCancel,
  onSave,
}: {
  initial?: ContextKeyPage;
  pending: boolean;
  onCancel: () => void;
  onSave: (draft: KeyPageDraft) => void;
}) {
  const { t } = useLocale();
  const id = useId();
  const [draft, setDraft] = useState<KeyPageDraft>({
    url: initial?.url ?? "",
    role: initial?.role ?? "other",
    topic: initial?.topic ?? "",
    notes: initial?.notes ?? "",
  });

  return (
    <form
      className="o-cx-form"
      aria-label={
        initial ? `Edit ${initial.url}` : t("Add a key page", "添加关键页面")
      }
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.url.trim() || pending) return;
        onSave(draft);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
    >
      <Field id={`${id}-url`} label={t("Page", "页面")}>
        <TextInput
          id={`${id}-url`}
          autoFocus
          value={draft.url}
          onChange={(event) => setDraft({ ...draft, url: event.target.value })}
          placeholder="example.com/pricing"
          maxLength={2048}
        />
      </Field>
      <div className="o-fld">
        <div className="o-fld-head">
          <span className="o-cx-label" aria-hidden>
            {t("Role", "用途")}
          </span>
        </div>
        <div className="o-cx-seg">
          <Seg
            label={t("Page role", "页面用途")}
            size="sm"
            value={draft.role}
            onChange={(role) => setDraft({ ...draft, role })}
            options={KEY_PAGE_ROLES.map((role) => ({
              value: role,
              label: t(ROLE_LABELS[role], ROLE_LABELS_ZH[role]),
            }))}
          />
        </div>
      </div>
      <div className="o-cx-form-grid">
        <Field
          id={`${id}-topic`}
          label={t("Target topic", "目标主题")}
          meta="Optional"
        >
          <TextInput
            id={`${id}-topic`}
            value={draft.topic}
            onChange={(event) =>
              setDraft({ ...draft, topic: event.target.value })
            }
            placeholder={t("e.g. pricing plans", "例如：定价方案")}
            maxLength={200}
          />
        </Field>
        <Field id={`${id}-notes`} label={t("Notes", "备注")} meta="Optional">
          <TextInput
            id={`${id}-notes`}
            value={draft.notes}
            onChange={(event) =>
              setDraft({ ...draft, notes: event.target.value })
            }
            maxLength={500}
          />
        </Field>
      </div>
      <FormActions
        pending={pending}
        disabled={!draft.url.trim()}
        onCancel={onCancel}
      />
    </form>
  );
}
