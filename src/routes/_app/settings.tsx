import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { usesBetterAuthClient } from "@/lib/auth-mode";
import { pageHead } from "@/client/lib/pageHead";
import { useLocale } from "@/client/lib/locale";
import {
  NavSeg,
  navLinkActive,
  WorkspacePage,
} from "@/client/features/settings/optic/layout";

export const Route = createFileRoute("/_app/settings")({
  head: () => pageHead("Settings"),
  component: SettingsLayout,
});

// Account-level settings, tabbed like project settings. Personal = the
// signed-in user (theme, API keys, analytics); Organization = the active org
// (team). Billing keeps its own page — it's linked from paywalls all over.
function SettingsLayout() {
  // Access / no-auth self-host has no memberships — the organization tab
  // would 404.
  const hasOrganization = usesBetterAuthClient();
  const { t } = useLocale();

  return (
    <WorkspacePage
      title={t("Settings", "设置")}
      nav={
        hasOrganization ? (
          <NavSeg label={t("Settings sections", "设置分类")}>
            <Link
              to="/settings"
              activeOptions={{ exact: true }}
              activeProps={navLinkActive}
            >
              {t("Personal", "个人")}
            </Link>
            <Link to="/settings/organization" activeProps={navLinkActive}>
              {t("Organization", "团队")}
            </Link>
          </NavSeg>
        ) : null
      }
    >
      <Outlet />
    </WorkspacePage>
  );
}
