export type LatLng = {
  lat: number;
  lng: number;
};

export type StatusBadge = {
  value: string;
  label: string;
  color: string;
};

export type Robot = {
  id: string;
  serial_number: string;
  name: string;
  model: string | null;
  status: StatusBadge;
  battery_level: number | null;
  is_online: boolean;
  is_available: boolean;
  location?: LatLng;
  last_seen_at: string | null;
  commissioned_at: string | null;
  created_at: string;
  api_token?: string;
};

export type TelemetryReading = {
  id: string;
  robot_id: string;
  location?: LatLng;
  battery_level: number | null;
  temperature: number | null;
  smoke_level: number | null;
  fire_detected: boolean;
  image_path: string | null;
  recorded_at: string | null;
  created_at: string;
};

export type FireType = {
  value: string;
  label: string;
  danger: string;
};

export type Command = {
  id: string;
  robot_id: string;
  incident_id: string | null;
  command_type: string;
  payload: Record<string, unknown> | null;
  status: {
    value: string;
    label: string;
  };
  issued_at: string | null;
  acknowledged_at: string | null;
  executed_at: string | null;
  issued_by?: { id: number; name: string } | null;
};

export type IncidentUpdate = {
  id: string;
  incident_id: string;
  note: string;
  action_taken: string;
  created_at: string;
  logged_by?: { id?: number; name: string };
};

export type OperatorRef = {
  id: number;
  name: string;
  email?: string;
};

export type Incident = {
  id: string;
  robot_id: string;
  status: StatusBadge;
  severity: StatusBadge;
  fire_type?: FireType;
  recommended_extinguisher: string | null;
  location?: LatLng;
  peak_temperature: number | null;
  peak_smoke_level: number | null;
  detected_at: string | null;
  resolved_at: string | null;
  duration: string;
  is_active: boolean;
  is_locked?: boolean;
  locked_at?: string | null;
  assigned_operator?: OperatorRef | null;
  locked_by?: OperatorRef | null;
  robot?: Robot;
  updates?: IncidentUpdate[];
  commands?: Command[];
};

export type TelemetryReceivedEvent = {
  reading: TelemetryReading;
  robot_id: string;
};

export type IncidentOpenedEvent = {
  incident: Incident;
};

export type IncidentUpdatedEvent = {
  incident: Incident;
};

export type CommandDispatchedEvent = {
  command: Command;
};

export type RobotStatusChangedEvent = {
  robot_id: string;
  serial_number: string;
  status: StatusBadge;
  battery_level: number | null;
  is_online: boolean;
  last_seen_at: string | null;
};

export type ConnectionStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "unavailable"
  | "failed";
