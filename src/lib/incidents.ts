import { isAxiosError } from "axios";
import api from "@/lib/api";
import type { Incident, IncidentUpdate } from "@/types/operations";

type Paginated<T> = {
  data: T[];
};

function unwrapResource<T>(body: T | { data: T }): T {
  if (body && typeof body === "object" && "data" in body) {
    return (body as { data: T }).data;
  }
  return body as T;
}

function unwrapIncidentPayload(body: {
  incident?: Incident | { data: Incident };
  data?: Incident;
}): Incident {
  if (body.incident) return unwrapResource(body.incident);
  if (body.data) return body.data;
  return unwrapResource(body as Incident | { data: Incident });
}

export async function fetchIncidents(params?: {
  status?: string;
  severity?: string;
  robot_id?: string;
  active?: boolean;
  per_page?: number;
}): Promise<Incident[]> {
  const res = await api.get<Paginated<Incident>>("/incidents", {
    params: { per_page: 50, ...params },
  });
  return res.data.data ?? [];
}

export async function fetchIncident(id: string): Promise<Incident> {
  const res = await api.get<Incident | { data: Incident }>(`/incidents/${id}`);
  return unwrapResource(res.data);
}

export async function updateIncident(
  id: string,
  payload: {
    status?: string;
    severity?: string;
    fire_type?: string;
  }
): Promise<Incident> {
  const res = await api.put<Incident | { data: Incident }>(
    `/incidents/${id}`,
    payload
  );
  return unwrapResource(res.data);
}

export async function addIncidentNote(
  id: string,
  payload: { note: string; action_taken: string }
): Promise<IncidentUpdate> {
  const res = await api.post<{ message: string; update: IncidentUpdate }>(
    `/incidents/${id}/updates`,
    payload
  );
  return res.data.update;
}

export async function assignIncident(
  id: string,
  operatorId?: number
): Promise<Incident> {
  const res = await api.post<{ message: string; incident: Incident }>(
    `/incidents/${id}/assign`,
    operatorId ? { operator_id: operatorId } : {}
  );
  return unwrapIncidentPayload(res.data);
}

export async function lockIncident(id: string): Promise<Incident> {
  const res = await api.post<{ message: string; incident: Incident }>(
    `/incidents/${id}/lock`
  );
  return unwrapIncidentPayload(res.data);
}

export async function unlockIncident(id: string): Promise<Incident> {
  const res = await api.post<{ message: string; incident: Incident }>(
    `/incidents/${id}/unlock`
  );
  return unwrapIncidentPayload(res.data);
}

export function incidentErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined;
    if (error.response?.status === 423) {
      return data?.message ?? "This incident is locked.";
    }
    const fieldError = data?.errors
      ? Object.values(data.errors).flat()[0]
      : undefined;
    if (typeof fieldError === "string") return fieldError;
    if (data?.message) return data.message;
  }
  return "Incident request failed.";
}
