import { create } from "zustand";

export type AppNotification = {
  id: string;
  type: "incident" | "command" | "fire" | "system";
  title: string;
  description?: string;
  href?: string;
  createdAt: string;
  read: boolean;
};

type NotificationState = {
  items: AppNotification[];
  push: (item: Omit<AppNotification, "read" | "createdAt"> & {
    createdAt?: string;
  }) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  clear: () => void;
};

export const useNotificationStore = create<NotificationState>((set) => ({
  items: [],

  push: (item) =>
    set((state) => {
      if (state.items.some((existing) => existing.id === item.id)) {
        return state;
      }
      const next: AppNotification = {
        ...item,
        createdAt: item.createdAt ?? new Date().toISOString(),
        read: false,
      };
      return { items: [next, ...state.items].slice(0, 40) };
    }),

  markAllRead: () =>
    set((state) => ({
      items: state.items.map((item) => ({ ...item, read: true })),
    })),

  markRead: (id) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, read: true } : item
      ),
    })),

  clear: () => set({ items: [] }),
}));
