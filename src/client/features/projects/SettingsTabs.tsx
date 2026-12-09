import { Link } from "@tanstack/react-router";
import { LanguageSwitcher } from "@/client/components/LanguageSwitcher";
import { useLocale } from "@/client/lib/locale";
import { NavSeg, navLinkActive } from "@/client/features/settings/optic/layout";

export function SettingsTabs({ projectId }: { projectId: string }) {
  const { t } = useLocale();
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2">
      <NavSeg label={t("Project settings sections", "项目设置分类")}>
        <Link
          to="/p/$projectId/settings"
          params={{ projectId }}
          activeOptions={{ exact: true }}
          activeProps={navLinkActive}
        >
          {t("General", "常规")}
        </Link>
        <Link
          to="/p/$projectId/settings/integrations"
          params={{ projectId }}
          activeProps={navLinkActive}
        >
          {t("Integrations", "集成")}
        </Link>
      </NavSeg>
      <LanguageSwitcher
        className="ml-auto"
        label={t("Interface language", "界面语言")}
      />
    </div>
  );
}
