// SanitasCore.Api\src\routes\appointments.ts
import { Hono } from "hono";
import { and, eq, gte, lt } from "drizzle-orm";
import { db } from "../db/index.js";
import { appointment, service } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import type { AppEnv } from "../types.js";

export const appointmentsRoute = new Hono<AppEnv>();
appointmentsRoute.use("*", authMiddleware);

// GET /api/appointments?date=2026-12-10
appointmentsRoute.get("/", async (c) => {
  const user = c.get("user");
  const date = c.req.query("date");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return c.json({ error: "date inválida" }, 400);

  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      id: appointment.id,
      name: appointment.name,
      phone: appointment.phone,
      time: appointment.time,
      service: service.name,
    })
    .from(appointment)
    .innerJoin(service, eq(service.id, appointment.serviceId))
    .where(and(eq(appointment.userId, user.id), gte(appointment.appointmentDate, start), lt(appointment.appointmentDate, end)));

  return c.json(rows);
});

appointmentsRoute.delete("/:id", async (c) => {
  const user = c.get("user");
  await db.delete(appointment).where(and(eq(appointment.id, c.req.param("id")), eq(appointment.userId, user.id)));
  return c.json({ ok: true });
});