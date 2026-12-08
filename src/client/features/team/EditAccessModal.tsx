import { useLocale } from "@/client/lib/locale";
import { useMutation } from "@tanstack/react-query";
import { revalidateLogic } from "@tanstack/react-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAppForm } from "@/client/components/form/useAppForm";
import { Btn, GlassDialog } from "@/client/components/optic";
import {
  ProjectAccessPicker,
  projectAccessSchema,
} from "@/client/features/team/ProjectAccessPicker";
import type { Member } from "@/client/features/team/TeamTableRows";
import { captureClientEvent } from "@/client/lib/posthog";
import { setMemberAccess } from "@/serverFunctions/organization";

export function EditAccessModal({
  member,
  onClose,
  onSaved,
}: {
  member: Member;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useLocale();
  const saveMutation = useMutation({
    mutationFn: (projectIds: string[] | null) =>
      setMemberAccess({ data: { memberId: member.id, projectIds } }),
    onSuccess: () => {
      captureClientEvent("team:member_access_change");
      toast.success(t("Access updated", "已更新权限"));
      onSaved();
      onClose();
    },
  });

  const form = useAppForm({
    defaultValues: { projectIds: member.projectIds },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: z.object({ projectIds: projectAccessSchema }) },
    onSubmit: ({ value }) => saveMutation.mutateAsync(value.projectIds),
  });

  return (
    <GlassDialog
      title={t("Edit access", "编辑权限")}
      description={
        <span data-ph-mask>{member.user.name || member.user.email}</span>
      }
      busy={saveMutation.isPending}
      onClose={onClose}
    >
      <form.AppForm>
        <form.Form>
          <form.Field name="projectIds">
            {(field) => (
              <ProjectAccessPicker
                value={field.state.value}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <div className="o-dialog-actions">
            <Btn
              variant="quiet"
              onClick={onClose}
              disabled={saveMutation.isPending}
            >
              {t("Cancel", "取消")}
            </Btn>
            <form.Subscribe
              selector={(state) => [
                state.values.projectIds?.length === 0,
                state.isSubmitting,
              ]}
            >
              {([noProjectsPicked, isSubmitting]) => (
                <Btn
                  type="submit"
                  variant="primary"
                  disabled={noProjectsPicked}
                  pending={isSubmitting}
                >
                  {t("Save", "保存")}
                </Btn>
              )}
            </form.Subscribe>
          </div>
        </form.Form>
      </form.AppForm>
    </GlassDialog>
  );
}
