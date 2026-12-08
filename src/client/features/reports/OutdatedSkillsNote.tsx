import { useLocale } from "@/client/lib/locale";
import { InfoIcon } from "@phosphor-icons/react";

/**
 * The agent saved this report in the format an old `seo-report` skill copy
 * carries. Only the person can update their skills, so the page says so.
 */
export function OutdatedSkillsNote() {
  const { t } = useLocale();
  return (
    <div className="o-rd-note" role="note">
      <InfoIcon aria-hidden />
      <span>
        {t(
          "This report uses an older format because the OpenSEO skills that wrote it are out of date.",
          "生成此报告时使用了较旧的 OpenSEO 技能，因此报告格式较旧。",
        )}
      </span>
      <a
        className="o-btn o-btn-quiet o-sm"
        href="https://openseo.so/docs/agent-setup#update-your-skills"
        target="_blank"
        rel="noreferrer"
      >
        {t("Update skills", "更新技能")}
      </a>
    </div>
  );
}
