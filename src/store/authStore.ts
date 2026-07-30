// src/store/authStore.ts
import { create } from "zustand";
import Cookies from "js-cookie";
import api from "@/lib/api";
import { disconnectReverb } from "@/lib/reverb";
import { useOperationsStore } from "@/store/operationsStore";

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  permissions: string[];
}

interface AuthStore {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user:      null,
  token:     Cookies.get("infernox_token") || null,
  isLoading: false,

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const res = await api.post("/auth/login", { email, password });
      const { token, user } = res.data;

      // Store token in cookie — persists across page refreshes
      Cookies.set("infernox_token", token, { expires: 7 });

      set({ token, user, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      disconnectReverb();
      useOperationsStore.getState().reset();
      Cookies.remove("infernox_token");
      set({ user: null, token: null });
      window.location.href = "/login";
    }
  },

  fetchMe: async () => {
    try {
      const res = await api.get("/auth/me");
      set({ user: res.data });
    } catch {
      Cookies.remove("infernox_token");
      set({ user: null, token: null });
    }
  },
}));