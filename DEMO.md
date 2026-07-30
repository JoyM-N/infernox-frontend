# INFERNOX Frontend — Demo Walkthrough

Use this script for a live demo with `infernox-api`, `infernox-frontend`, and `infernox-simulator` running.

## Prep

1. Start Laravel API on `:8000` and Reverb on `:8081`
2. Start Next.js: `npm run dev` → `:3000`
3. Start the robot simulator so telemetry streams
4. Have credentials ready (seeded): `operator@infernox.com` / `password123`  
   For admin surfaces: `admin@infernox.com` / `password123`

## Script (~5–7 min)

### 1. Sign in
- Open `http://localhost:3000`
- Sign in as operator
- Show toast: welcome → land on Operations Dashboard
- Point out navbar **Live** pill (green = Reverb connected)

### 2. Live dashboard
- Stat cards update from fleet snapshot + live events
- Map: robot GPS markers (orange), incident pulse (red)
- Select a robot → telemetry gauges move with readings
- If fire/incident opens mid-demo: toast alert + critical banner

### 3. Respond to an incident
- From the critical banner: **Investigate** or **Dispatch**
- Or open **Incidents** → open an incident
- Set fire type → show recommended extinguisher
- Add an operator note
- **Dispatch suppress** → toast + Commands feed updates

### 4. Robot control
- Open **Robots** → open a unit
- Send **Suppress**, **Siren**, or **Move to** with coordinates
- Show **Command history**

### 5. Admin only (optional)
- Sign out → sign in as `admin@infernox.com`
- **Provision robot** → copy one-time API token
- Show rotate token / decommission (don’t destroy demo units unless intentional)

### 6. Close
- **Analytics** snapshot charts
- **Settings** — role, permissions, realtime status
- Sign out

## Talking points

- Frontend never touches the DB — HTTP + WebSockets only
- Operators monitor/command; only `super_admin` provisions/deletes/rotates tokens
- Phase 5 dashboard is the core demo; 6–7 deepen robots/incidents; 8 is polish (toasts, motion, loading)
