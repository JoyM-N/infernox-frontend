import { useAuthStore } from "@/store/authStore";

export function useIsSuperAdmin(): boolean {
  return useAuthStore((s) => s.user?.role === "super_admin");
}

export function useCanSendCommands(): boolean {
  return useAuthStore((s) => {
    const user = s.user;
    if (!user) return false;
    if (user.role === "super_admin") return true;
    return user.permissions.includes("commands.send");
  });
}

export function useCanUpdateRobots(): boolean {
  return useAuthStore((s) => {
    const user = s.user;
    if (!user) return false;
    if (user.role === "super_admin") return true;
    return user.permissions.includes("robots.update");
  });
}
