import { isAxiosError } from "axios";
import api from "@/lib/api";

export type RegisteredUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type RegisterUserInput = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role: "operator" | "viewer";
};

export async function registerUser(
  input: RegisterUserInput
): Promise<RegisteredUser> {
  const res = await api.post<{ message: string; user: RegisteredUser }>(
    "/auth/register",
    input
  );
  return res.data.user;
}

export function registerErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined;
    const fieldError = data?.errors
      ? Object.values(data.errors).flat()[0]
      : undefined;
    if (typeof fieldError === "string") return fieldError;
    if (data?.message) return data.message;
  }
  return "Could not create account.";
}
