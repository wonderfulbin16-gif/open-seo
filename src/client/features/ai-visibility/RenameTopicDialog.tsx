import { useLocale } from "@/client/lib/locale";
import { useId, useState } from "react";
import { Btn, GlassDialog } from "@/client/components/optic";
import { Field, FieldLabel } from "@/client/components/ui/field";
import { Input } from "@/client/components/ui/input";

/** Renames a topic. A saved topic's name moves its prompts into that topic. */
export function RenameTopicDialog({
  topic,
  onClose,
  onRename,
}: {
  topic: string;
  onClose: () => void;
  onRename: (name: string) => void;
}) {
  const { t } = useLocale();
  const inputId = useId();
  const [name, setName] = useState(topic);
  const next = name.trim();
  return (
    <GlassDialog
      title={t("Rename topic", "重命名主题")}
      closeButton
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onRename(next);
        }}
      >
        <Field>
          <FieldLabel htmlFor={inputId}>
            {t("Topic name", "主题名称")}
          </FieldLabel>
          <Input
            id={inputId}
            autoFocus
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <div className="o-dialog-actions">
          <Btn variant="quiet" onClick={onClose}>
            {t("Cancel", "取消")}
          </Btn>
          <Btn
            type="submit"
            variant="primary"
            disabled={!next || next === topic}
          >
            {t("Rename", "重命名")}
          </Btn>
        </div>
      </form>
    </GlassDialog>
  );
}
