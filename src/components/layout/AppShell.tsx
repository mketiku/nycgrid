import { AppNav } from "@/components/layout/AppNav";
import { AppFooter } from "@/components/layout/AppFooter";
import { MOBILE_NAV_CLEARANCE_CLASS } from "@/components/layout/mobileNav";

interface AppShellProps {
  children: React.ReactNode;
  nav?: boolean;
  footer?: boolean;
}

/**
 * The chrome around a page: app nav, the skip-link target and the footer.
 * Route group layouts choose which parts a page gets, so nothing has to
 * decide from the pathname at render time.
 */
export function AppShell({ children, nav = true, footer = true }: AppShellProps) {
  return (
    <>
      {nav && <AppNav />}
      <div id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </div>
      {footer && (
        <div
          data-testid="app-shell-footer"
          className={`empty:hidden desktop-layout:pb-0 ${MOBILE_NAV_CLEARANCE_CLASS}`}
        >
          <AppFooter />
        </div>
      )}
    </>
  );
}
