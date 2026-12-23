// SanitasCore\SanitasCore.Api\src\lib\plans.ts
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { subscription } from "../db/schema.js";

export const PLANS = {
  ESSENCIAL:    { professionals: 1,  services: 1,        monthlyAppointments: 30,   reminders: false, whatsapp: false },
  PROFESSIONAL: { professionals: 1,  services: Infinity, monthlyAppointments: Infinity, reminders: true, whatsapp: true },
  CLINICA:      { professionals: 10, services: Infinity, monthlyAppointments: Infinity, reminders: true, whatsapp: true },
} as const;

export type Plan = keyof typeof PLANS;

/** Plano que vale agora: plano pago só conta com a assinatura em dia. */
export async function getPlan(userId: string, conn: Pick<typeof db, "select"> = db): Promise<Plan> {
  const [sub] = await conn.select().from(subscription).where(eq(subscription.userId, userId));
  return sub && ["active", "trialing"].includes(sub.status) ? sub.plan : "ESSENCIAL";
}
