import { useLocale } from "@/client/lib/locale";
import { useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { Link } from "@tanstack/react-router";
import { PlusIcon } from "@phosphor-icons/react";
import { Btn, Panel } from "@/client/components/optic";
import {
  WebsiteCompetitorRow,
  type WebsiteCompetitor,
} from "./WebsiteCompetitorRow";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/client/components/ui/field";
import { Input } from "@/client/components/ui/input";
import { Note } from "@/client/features/settings/optic/layout";
import type {
  SaveProjectWebsiteSetup,
  WebsiteResearch,
} from "@/types/schemas/projectWebsite";

export function WebsiteSetupReview({
  projectId,
  research,
  saving,
  error,
  onSave,
  onBack,
}: {
  projectId: string;
  research: WebsiteResearch;
  saving: boolean;
  error: boolean;
  onSave: (accepted: Omit<SaveProjectWebsiteSetup, "projectId">) => void;
  /** Omit when there is no earlier step to return to. */
  onBack?: () => void;
}) {
  const { t } = useLocale();
  const [brandName, setBrandName] = useState(research.name);
  const [competitors, setCompetitors] = useState<WebsiteCompetitor[]>(
    research.competitors.map(({ name, domain, notes }) => ({
      id: uuidv4(),
      name,
      domain,
      notes,
    })),
  );
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <Panel as="div" className="o-setup o-setup-wide">
      <form
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            name: brandName.trim(),
            domain: research.domain,
            overview: research.overview,
            suggestedTopics: research.suggestedTopics,
            suggestedKeywords: research.suggestedKeywords,
            competitors: competitors.map(({ name, domain, notes }) => ({
              name,
              domain,
              notes,
            })),
          });
        }}
      >
        <div>
          <h1 className="o-setup-title">
            {research.preserveCompetitors
              ? t("Complete project setup", "完成项目设置")
              : t("Edit your brand and competitors", "编辑品牌和竞争对手")}
          </h1>
          <p className="o-setup-lede">
            {t("You can edit your", "你可以编辑")}{" "}
            <Link to="/p/$projectId/context" params={{ projectId }}>
              {t("project context", "背景资料")}
            </Link>{" "}
            {t("at any time.", "。")}
          </p>
        </div>
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          <Field>
            <FieldLabel htmlFor="setup-brand-name">
              {t("Brand name", "品牌名称")}
            </FieldLabel>
            <Input
              id="setup-brand-name"
              value={brandName}
              onChange={(event) => setBrandName(event.target.value)}
              maxLength={120}
              required
            />
            <FieldDescription>
              {t(
                "We look for this name in AI answers.",
                "系统会在 AI 回答中查找此名称。",
              )}
            </FieldDescription>
          </Field>
          {research.preserveCompetitors ? (
            <p className="o-setup-lede">
              {t(
                "We’ll use the competitors already saved in your project context.",
                "系统会使用背景资料中已保存的竞争对手。",
              )}
            </p>
          ) : (
            <div className="o-setup-table">
              <table>
                <thead>
                  <tr>
                    <th>{t("Name", "名称")}</th>
                    <th>{t("Website", "网站")}</th>
                    <th>
                      <span className="sr-only">{t("Actions", "操作")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {competitors.map((competitor, index) => (
                    <WebsiteCompetitorRow
                      key={competitor.id}
                      competitor={competitor}
                      index={index}
                      editing={editing === competitor.id}
                      onChange={(changed) =>
                        setCompetitors(
                          competitors.map((row) =>
                            row.id === changed.id ? changed : row,
                          ),
                        )
                      }
                      onEdit={() =>
                        setEditing(
                          editing === competitor.id ? null : competitor.id,
                        )
                      }
                      onRemove={() =>
                        setCompetitors(
                          competitors.filter((row) => row.id !== competitor.id),
                        )
                      }
                    />
                  ))}
                  <tr>
                    <td colSpan={3} className="text-right">
                      <Btn
                        variant="quiet"
                        size="sm"
                        icon={<PlusIcon aria-hidden />}
                        disabled={competitors.length >= 100}
                        onClick={() => {
                          const id = uuidv4();
                          setCompetitors([
                            ...competitors,
                            { id, name: "", domain: "", notes: "" },
                          ]);
                          setEditing(id);
                        }}
                      >
                        {t("Add competitor", "添加竞争对手")}
                      </Btn>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          {error && (
            <Note tone="bad">
              {t(
                "We couldn’t save your project. Check the competitor names and websites, then try again.",
                "无法保存项目。请检查竞争对手的名称和网站后重试。",
              )}
            </Note>
          )}
          <div className="flex items-center justify-between gap-3">
            {onBack ? (
              <Btn onClick={onBack}>{t("Back", "返回")}</Btn>
            ) : (
              <span />
            )}
            <Btn
              type="submit"
              variant="primary"
              pending={saving}
              disabled={
                !brandName.trim() ||
                competitors.some(
                  (row) => !row.name.trim() || !row.domain.trim(),
                )
              }
            >
              {t("Continue", "继续")}
            </Btn>
          </div>
        </fieldset>
      </form>
    </Panel>
  );
}
