// SanitasCore.Web\src\types.ts
/* ==========================================
   Usuário
========================================== */

export type AccountType = "PROFISSIONAL" | "CLINICA";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;

  accountType: AccountType;
  specialty: string | null;
  address: string | null;
  phone: string | null;
  status: boolean | null;
  timeZone: string | null;

  createdAt: string;
  updatedAt: string;
}

/* ==========================================
   Serviços
========================================== */

export interface Service {
  id: string;
  name: string;
  price: string;
  duration: number;
  status: boolean | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateService {
  name: string;
  price: number;
  duration: number;
}

/* ==========================================
   Agendamentos
========================================== */

// Formato retornado pelo GET /api/appointments
export interface Appointment {
  id: string;
  name: string;
  phone: string;
  time: string;
  service: string;
}

/* ==========================================
   Lembretes
========================================== */

export interface Reminder {
  id: string;
  description: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReminder {
  description: string;
}

/* ==========================================
   Assinatura
========================================== */

export type Plan =
  | "ESSENCIAL"
  | "PROFESSIONAL"
  | "CLINICA";

export interface Subscription {
  id: string;
  status: string;
  plan: Plan;
  priceId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}
