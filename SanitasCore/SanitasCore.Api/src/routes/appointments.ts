// SanitasCore.Api\src\routes\appointments.ts
import { Hono } from "hono";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db/index.js";
import { appointment, professional, service } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import { getPlan, PLANS } from "../lib/plans.js";
import type { AppEnv } from "../types.js";

export const appointmentsRoute = new Hono<AppEnv>();
appointmentsRoute.use("*", authMiddleware);

const validDate = zValidator("query", z.object({ date: z.iso.date() }), (result, c) => {
  if (!result.success) return c.json({ error: "Data inválida" }, 400);
});

const validId = zValidator("param", z.object({ id: z.uuid() }), (result, c) => {
  if (!result.success) return c.json({ error: "Agendamento não encontrado" }, 404);
});

// Aceita telefone brasileiro com ou sem o código do país
function whatsappLink(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const full = digits.length >= 12 && digits.startsWith("55") ? digits : `55${digits}`;
  return `https://wa.me/${full}`;
}

// GET /api/appointments?date=2026-12-10
appointmentsRoute.get("/", validDate, async (c) => {
  const userId = c.get("user").id;
  const { whatsapp } = PLANS[await getPlan(userId)];

  const start = new Date(`${c.req.valid("query").date}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      id: appointment.id,
      name: appointment.name,
      phone: appointment.phone,
      time: appointment.time,
      service: service.name,
      professionalName: professional.name, // null = o próprio dono da conta
    })
    .from(appointment)
    .innerJoin(service, eq(service.id, appointment.serviceId))
    .leftJoin(professional, eq(professional.id, appointment.professionalId))
    .where(and(
      eq(appointment.userId, userId),
      gte(appointment.appointmentDate, start),
      lt(appointment.appointmentDate, end),
    ))
    .orderBy(asc(appointment.time));

  return c.json(rows.map((r) => ({ ...r, whatsappUrl: whatsapp ? whatsappLink(r.phone) : null })));
});

// DELETE /api/appointments/:id (cancela e libera o horário)
appointmentsRoute.delete("/:id", validId, async (c) => {
  const [deleted] = await db
    .delete(appointment)
    .where(and(eq(appointment.id, c.req.valid("param").id), eq(appointment.userId, c.get("user").id)))
    .returning({ id: appointment.id });
  if (!deleted) return c.json({ error: "Agendamento não encontrado" }, 404);
  return c.json({ ok: true });
});