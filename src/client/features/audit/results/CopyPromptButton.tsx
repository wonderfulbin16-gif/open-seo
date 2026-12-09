import { useLocale } from "@/client/lib/locale";
import type { ComponentProps } from "react";
import { CopyButton } from "@/client/components/optic";

/** Copies a prompt for an AI coding agent, built from the audit's issues. */
export function CopyPromptButton({
  build,
  ...props
}: { build: () => Promise<string> } & Pick<
  ComponentProps<typeof CopyButton>,
  "variant" | "className" | "title" | "ariaLabel"
>) {
  const { t } = useLocale();
  return (
    <CopyButton
      value={build}
      label={t("Copy prompt", "复制提示词")}
      successMessage={t("Prompt copied", "已复制提示词")}
      loadFailed="Couldn't load the issues for the prompt. Try again."
      {...props}
    />
  );
}
