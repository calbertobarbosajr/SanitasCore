// SanitasCore\SanitasCore.Api\src\routes\public.ts


import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, eq, gte, isNull, lt, min, or } from "drizzle-orm";
import { db } from "../db/index.js";
import { appointment, professional, service, user } from "../db/schema.js";
import { getPlan, PLANS } from "../lib/plans.js";
import { withUserLock } from "../lib/limits.js";

const fields = { id: user.id, name: user.name, specialty: user.specialty, address: user.address,
  accountType: user.accountType, status: user.status, times: user.times,
  image: user.image, phone: user.phone };

const booking = z.object({
  name: z.string().trim().min(1), email: z.email(), phone: z.string().min(10),
  date: z.iso.date(), time: z.string().regex(/^\d{2}:\d{2}$/),
  serviceId: z.uuid(), professionalId: z.uuid().optional(),
});

export const publicRoute = new Hono()
  // Página inicial: só quem está ativo, com o menor preço
  .get("/providers", async (c) => c.json(await db
    .select({ ...fields, minPrice: min(service.price) })
    .from(user)
    .leftJoin(service, and(eq(service.userId, user.id), eq(service.status, true)))
    .where(or(isNull(user.status), eq(user.status, true)))
    .groupBy(user.id)
    .orderBy(user.name)))
  // Horários já reservados em um dia
  .get("/providers/:id/taken", zValidator("query", z.object({ date: z.iso.date(), professionalId: z.uuid().optional() })), async (c) => {
    const { date, professionalId } = c.req.valid("query");
    const rows = await db.select({ time: appointment.time }).from(appointment).where(and(
      eq(appointment.userId, c.req.param("id")),
      eq(appointment.appointmentDate, new Date(`${date}T00:00:00Z`)),
      professionalId ? eq(appointment.professionalId, professionalId) : isNull(appointment.professionalId)));
    return c.json(rows.map((r) => r.time));
  })
  .get("/providers/:id", async (c) => {
    const id = c.req.param("id");
    const [provider] = await db.select(fields).from(user).where(eq(user.id, id));
    if (!provider) return c.json({ error: "Não encontrado" }, 404);
    const max = PLANS[await getPlan(id)].professionals - 1;
    const services = await db.select().from(service).where(and(eq(service.userId, id), eq(service.status, true)));
    const team = await db.select().from(professional).where(eq(professional.userId, id))
      .orderBy(professional.createdAt);
    return c.json({ ...provider, services, professionals: team.slice(0, max) });
  })
  .post("/providers/:id/appointments", zValidator("json", booking), async (c) => {
    const userId = c.req.param("id");
    const { date, professionalId, ...data } = c.req.valid("json");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
    if (date < today) return c.json({ error: "Escolha uma data futura." }, 400);
    const day = new Date(`${date}T00:00:00Z`);
    const monthStart = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1));
    const nextMonth = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1));

    const result = await withUserLock(userId, async (tx) => {
      const [owner] = await tx.select().from(user).where(eq(user.id, userId));
      if (!owner || owner.status === false) return { error: "Agenda indisponível.", code: 404 as const };
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: owner.timeZone || "America/Sao_Paulo" }).format(new Date());
      if (date < today) return { error: "Escolha uma data futura.", code: 400 as const };
      if (owner.times?.length && !owner.times.includes(data.time)) return { error: "Horário inválido.", code: 400 as const };

      const [svc] = await tx.select().from(service).where(and(
        eq(service.id, data.serviceId), eq(service.userId, userId), eq(service.status, true)));
      if (!svc) return { error: "Serviço inválido.", code: 400 as const };

      const limits = PLANS[await getPlan(userId, tx)];
      if (professionalId) {
        const team = await tx.select().from(professional).where(eq(professional.userId, userId))
          .orderBy(professional.createdAt);
        if (!team.slice(0, limits.professionals - 1).some((p) => p.id === professionalId)) {
          return { error: "Profissional indisponível.", code: 400 as const };
        }
      }

      const inMonth = await tx.$count(appointment, and(eq(appointment.userId, userId),
        gte(appointment.appointmentDate, monthStart), lt(appointment.appointmentDate, nextMonth)));
      if (inMonth >= limits.monthlyAppointments) return { error: "Agenda lotada neste mês.", code: 403 as const };

      const taken = await tx.$count(appointment, and(eq(appointment.userId, userId),
        eq(appointment.appointmentDate, day), eq(appointment.time, data.time),
        professionalId ? eq(appointment.professionalId, professionalId) : isNull(appointment.professionalId)));
      if (taken) return { error: "Horário já reservado.", code: 409 as const };

      const [row] = await tx.insert(appointment)
        .values({ ...data, userId, professionalId, appointmentDate: day }).returning({ id: appointment.id });
      return { id: row!.id };
    });

    return "error" in result ? c.json({ error: result.error }, result.code) : c.json(result, 201);
  });




/*
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, eq, gte, isNull, lt } from "drizzle-orm";
import { db } from "../db/index.js";
import { appointment, professional, service, user } from "../db/schema.js";
import { getPlan, PLANS } from "../lib/plans.js";
import { withUserLock } from "../lib/limits.js";

const fields = { id: user.id, name: user.name, specialty: user.specialty, address: user.address,
  accountType: user.accountType, status: user.status, times: user.times };

const booking = z.object({
  name: z.string().trim().min(1), email: z.email(), phone: z.string().min(10),
  date: z.iso.date(), time: z.string().regex(/^\d{2}:\d{2}$/),
  serviceId: z.uuid(), professionalId: z.uuid().optional(),
});

export const publicRoute = new Hono()
  .get("/providers", async (c) => c.json(await db.select(fields).from(user)))
  .get("/providers/:id", async (c) => {
    const id = c.req.param("id");
    const [provider] = await db.select(fields).from(user).where(eq(user.id, id));
    if (!provider) return c.json({ error: "Não encontrado" }, 404);
    const max = PLANS[await getPlan(id)].professionals - 1;
    const services = await db.select().from(service).where(and(eq(service.userId, id), eq(service.status, true)));
    const team = await db.select().from(professional).where(eq(professional.userId, id))
      .orderBy(professional.createdAt);
    return c.json({ ...provider, services, professionals: team.slice(0, max) });
  })
  .post("/providers/:id/appointments", zValidator("json", booking), async (c) => {
    const userId = c.req.param("id");
    const { date, professionalId, ...data } = c.req.valid("json");
    const day = new Date(`${date}T00:00:00Z`);
    const monthStart = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1));
    const nextMonth = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1));

    const result = await withUserLock(userId, async (tx) => {
      const [owner] = await tx.select().from(user).where(eq(user.id, userId));
      if (!owner || owner.status === false) return { error: "Agenda indisponível.", code: 404 as const };
      if (owner.times?.length && !owner.times.includes(data.time)) return { error: "Horário inválido.", code: 400 as const };

      const [svc] = await tx.select().from(service).where(and(
        eq(service.id, data.serviceId), eq(service.userId, userId), eq(service.status, true)));
      if (!svc) return { error: "Serviço inválido.", code: 400 as const };

      const limits = PLANS[await getPlan(userId, tx)];
      if (professionalId) {
        const team = await tx.select().from(professional).where(eq(professional.userId, userId))
          .orderBy(professional.createdAt);
        if (!team.slice(0, limits.professionals - 1).some((p) => p.id === professionalId)) {
          return { error: "Profissional indisponível.", code: 400 as const };
        }
      }

      const inMonth = await tx.$count(appointment, and(eq(appointment.userId, userId),
        gte(appointment.appointmentDate, monthStart), lt(appointment.appointmentDate, nextMonth)));
      if (inMonth >= limits.monthlyAppointments) return { error: "Agenda lotada neste mês.", code: 403 as const };

      const taken = await tx.$count(appointment, and(eq(appointment.userId, userId),
        eq(appointment.appointmentDate, day), eq(appointment.time, data.time),
        professionalId ? eq(appointment.professionalId, professionalId) : isNull(appointment.professionalId)));
      if (taken) return { error: "Horário já reservado.", code: 409 as const };

      const [row] = await tx.insert(appointment)
        .values({ ...data, userId, professionalId, appointmentDate: day }).returning({ id: appointment.id });
      return { id: row!.id };
    });

    return "error" in result ? c.json({ error: result.error }, result.code) : c.json(result, 201);
  });
*/