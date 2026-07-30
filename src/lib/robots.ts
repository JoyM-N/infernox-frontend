import api from "@/lib/api";
import type { Command, Robot } from "@/types/operations";

type Paginated<T> = {
  data: T[];
};

export type ProvisionRobotInput = {
  serial_number: string;
  name: string;
  model: string;
};

function unwrapResource<T>(body: T | { data: T }): T {
  if (body && typeof body === "object" && "data" in body) {
    return (body as { data: T }).data;
  }
  return body as T;
}

export async function fetchRobots(params?: {
  search?: string;
  status?: string;
  low_battery?: boolean;
}): Promise<Robot[]> {
  const res = await api.get<Paginated<Robot>>("/robots", {
    params: { per_page: 100, ...params },
  });
  return res.data.data ?? [];
}

export async function fetchRobot(id: string): Promise<Robot> {
  const res = await api.get<Robot | { data: Robot }>(`/robots/${id}`);
  return unwrapResource(res.data);
}

export async function provisionRobot(
  input: ProvisionRobotInput
): Promise<Robot> {
  const res = await api.post<Robot | { data: Robot }>("/robots", input);
  return unwrapResource(res.data);
}

export async function updateRobot(
  id: string,
  input: Partial<Pick<Robot, "name" | "model">>
): Promise<Robot> {
  const res = await api.put<Robot | { data: Robot }>(`/robots/${id}`, input);
  return unwrapResource(res.data);
}

export async function decommissionRobot(id: string): Promise<void> {
  await api.delete(`/robots/${id}`);
}

export async function rotateRobotToken(id: string): Promise<string> {
  const res = await api.post<{ message: string; api_token: string }>(
    `/robots/${id}/rotate-token`
  );
  return res.data.api_token;
}

export async function fetchRobotCommands(robotId: string): Promise<Command[]> {
  const res = await api.get<Paginated<Command>>(`/robots/${robotId}/commands`);
  return res.data.data ?? [];
}
