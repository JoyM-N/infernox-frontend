"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActiveIncidentCount } from "@/hooks/useReverb";
import { navVisibleForRole, primaryNav, secondaryNav } from "@/lib/navigation";
import { useAuthStore } from "@/store/authStore";

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

type SidebarProps = {
  mobileOpen?: boolean;
  onNavigate?: () => void;
};

export function Sidebar({ mobileOpen = false, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const activeIncidents = useActiveIncidentCount();
  const role = useAuthStore((s) => s.user?.role);

  const primary = primaryNav.filter((item) => navVisibleForRole(item, role));
  const secondary = secondaryNav.filter((item) =>
    navVisibleForRole(item, role)
  );

  return (
    <>
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onNavigate}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-52 flex-col border-r border-void-800 bg-void-950 transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <nav className="flex flex-1 flex-col gap-1 px-2 py-4">
          {primary.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            const showIncidentDot =
              item.href === "/dashboard/incidents" && activeIncidents > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
                className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  active
                    ? "border border-flame-600/70 bg-flame-950/50 text-flame-400"
                    : "border border-transparent text-void-400 hover:bg-void-900 hover:text-white"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                <span className="truncate font-medium">{item.shortLabel}</span>
                {showIncidentDot && (
                  <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-col gap-1 border-t border-void-800 px-2 py-4">
          {secondary.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  active
                    ? "border border-flame-600/70 bg-flame-950/50 text-flame-400"
                    : "border border-transparent text-void-400 hover:bg-void-900 hover:text-white"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                <span className="truncate font-medium">{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </aside>
    </>
  );
}
