import {
  AlertTriangle,
  Bot,
  Gamepad2,
  LayoutGrid,
  LineChart,
  Settings,
  Terminal,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  /** When set, only show for this role */
  roles?: Array<"super_admin" | "operator" | "viewer">;
};

export const primaryNav: NavItem[] = [
  {
    href: "/dashboard",
    label: "Operations Dashboard",
    shortLabel: "Dashboard",
    icon: LayoutGrid,
  },
  { href: "/dashboard/robots", label: "Robots", shortLabel: "Robots", icon: Bot },
  {
    href: "/dashboard/incidents",
    label: "Incidents",
    shortLabel: "Incidents",
    icon: AlertTriangle,
  },
  {
    href: "/dashboard/commands",
    label: "Commands",
    shortLabel: "Commands",
    icon: Terminal,
  },
  {
    href: "/dashboard/manual-control",
    label: "Manual control",
    shortLabel: "Manual",
    icon: Gamepad2,
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    shortLabel: "Analytics",
    icon: LineChart,
  },
];

export const secondaryNav: NavItem[] = [
  {
    href: "/dashboard/operators",
    label: "Operators",
    shortLabel: "Operators",
    icon: Users,
    roles: ["super_admin"],
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    shortLabel: "Settings",
    icon: Settings,
  },
];

export function navVisibleForRole(
  item: NavItem,
  role: string | null | undefined
): boolean {
  if (!item.roles) return true;
  if (!role) return false;
  return item.roles.includes(role as "super_admin" | "operator" | "viewer");
}

export function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/dashboard/robots")) return "Robots";
  if (pathname.startsWith("/dashboard/incidents")) return "Incidents";
  if (pathname.startsWith("/dashboard/commands")) return "Commands";
  if (pathname.startsWith("/dashboard/manual-control")) return "Manual control";
  if (pathname.startsWith("/dashboard/analytics")) return "Analytics";
  if (pathname.startsWith("/dashboard/operators")) return "Operators";
  if (pathname.startsWith("/dashboard/settings")) return "Settings";
  const all = [...primaryNav, ...secondaryNav];
  const exact = all.find((item) => item.href === pathname);
  if (exact) return exact.label;
  return "Operations Dashboard";
}

export function getUserInitials(name: string | undefined | null): string {
  if (!name?.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
