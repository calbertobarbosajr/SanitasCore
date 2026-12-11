// SanitasCore.Web\src\types\index.ts
export interface ServiceItem {
  n: string;
  p: number;
}

export interface Provider {
  id: string;
  type: 'clinica' | 'profissional';
  name: string;
  spec: string;
  addr: string;
  active: boolean;
  start: string;
  end: string;
  tz: string;
  services: ServiceItem[];
}

export interface Appointment {
  id: string;
  pid: string;
  date: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  service: string;
}

export interface Reminder {
  id: string;
  text: string;
  done: boolean;
}

export interface AppState {
  providers: Provider[];
  appts: Appointment[];
  reminders: Reminder[];
  me: string | null;
  plan: string;
}

export interface Service {
  id: string;
  name: string;
  price: string; // numeric do Postgres chega como string
  duration: number;
  status: boolean | null;
}

export interface Reminder {
  id: string;
  description: string;
}