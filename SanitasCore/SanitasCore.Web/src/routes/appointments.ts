// SanitasCore.Api\src\routes\appointments.ts
import { Hono } from "hono";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db/index.js";
//import { appointment, service, user } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import type { AppEnv } from "../types.js";

import { appointment } from "../db/schema.js";
import { service} from "../db/schema.js";
import { user } from "../db/schema.js";

export const appointmentsRoute = new Hono<AppEnv>();

// ==========================================
// ROTAS PÚBLICAS (Para pacientes agendarem)
// ==========================================

// 1. Obter dados do profissional e horários bloqueados em uma data
appointmentsRoute.get("/public/:userId", async (c) => {
  const userId = c.req.param("userId");
  const dateParam = c.req.query("date");

  // Buscar profissional com seus serviços
  const provider = await db.query.user.findFirst({
    where: eq(user.id, userId),
    with: {
      services: true,
    },
  });

  if (!provider) {
    return c.json({ error: "Profissional não encontrado" }, 404);
  }

  let blockedSlots: string[] = [];

  // Se uma data foi fornecida, calcular os horários bloqueados
  if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    const startOfDay = new Date(`${dateParam}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateParam}T23:59:59.999Z`);

    const dayAppointments = await db
      .select({
        time: appointment.time,
        duration: service.duration,
      })
      .from(appointment)
      .innerJoin(service, eq(appointment.serviceId, service.id))
      .where(
        and(
          eq(appointment.userId, userId),
          gte(appointment.appointmentDate, startOfDay),
          lte(appointment.appointmentDate, endOfDay)
        )
      );

    const blockedSet = new Set<string>();
    const userTimes = provider.times || []; // Fallback para array vazio

    for (const apt of dayAppointments) {
      const requiredSlots = Math.ceil((apt.duration || 30) / 30);
      const startIndex = userTimes.indexOf(apt.time);

      if (startIndex !== -1) {
        // Bloqueia a sequência de slots baseada na duração do serviço
        for (let i = 0; i < requiredSlots; i++) {
          const blockedSlot = userTimes[startIndex + i];
          if (blockedSlot) blockedSet.add(blockedSlot);
        }
      } else {
        // Fallback: se o horário não estiver na lista de times, bloqueia apenas ele
        blockedSet.add(apt.time);
      }
    }
    blockedSlots = Array.from(blockedSet);
  }

  // Retornamos apenas os dados necessários para o frontend
  return c.json({
    provider: {
      id: provider.id,
      name: provider.name,
      specialty: provider.specialty,
      address: provider.address,
      timeZone: provider.timeZone,
      times: provider.times,
      services: provider.services,
    },
    blockedSlots,
  });
});

// 2. Criar um novo agendamento (Público)
const createApptSchema = z.object({
  userId: z.string().min(1, "ID do profissional é obrigatório"),
  serviceId: z.string().min(1, "Serviço é obrigatório"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido"),
  name: z.string().min(1, "Nome é obrigatório"),
  email: z.string().email("E-mail inválido"),
  phone: z.string().min(10, "Telefone inválido"),
});

appointmentsRoute.post("/public", zValidator("json", createApptSchema), async (c) => {
  const data = c.req.valid("json");

  // ✅ PREVENÇÃO DE RACE CONDITION: Verificar se o horário ainda está livre
  const targetDate = new Date(`${data.date}T00:00:00.000Z`); // Ajuste de fuso pode ser necessário dependendo da sua lógica de TZ
  
  const existingAppt = await db
    .select({ id: appointment.id })
    .from(appointment)
    .where(
      and(
        eq(appointment.userId, data.userId),
        eq(appointment.appointmentDate, targetDate),
        eq(appointment.time, data.time)
      )
    )
    .limit(1);

  if (existingAppt.length > 0) {
    return c.json({ error: "Este horário acabou de ser ocupado. Por favor, escolha outro." }, 409);
  }

  // Criar o agendamento
  const [newAppointment] = await db
    .insert(appointment)
    .values({
      userId: data.userId,
      serviceId: data.serviceId,
      appointmentDate: targetDate,
      time: data.time,
      name: data.name,
      email: data.email,
      phone: data.phone,
    })
    .returning();

  return c.json({ message: "Agendamento confirmado com sucesso!", data: newAppointment }, 201);
});

// ==========================================
// ROTAS PROTEGIDAS (Para o dono da clínica)
// ==========================================
appointmentsRoute.use("*", authMiddleware);

// GET /api/appointments (Lista do dia para o dono)
appointmentsRoute.get("/", async (c) => {
  const userAuth = c.get("user");
  const date = c.req.query("date");
  
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return c.json({ error: "Parâmetro 'date' inválido. Use YYYY-MM-DD" }, 400);
  }

  const start = new Date(`${date}T00:00:00.000Z`);
  const end = new Date(`${date}T23:59:59.999Z`);

  const rows = await db
    .select({
      id: appointment.id,
      name: appointment.name,
      phone: appointment.phone,
      time: appointment.time,
      service: service.name,
    })
    .from(appointment)
    .innerJoin(service, eq(appointment.serviceId, service.id))
    .where(
      and(
        eq(appointment.userId, userAuth.id),
        gte(appointment.appointmentDate, start),
        lte(appointment.appointmentDate, end)
      )
    );

  return c.json(rows);
});

// DELETE /api/appointments/:id (Cancelar agendamento)
appointmentsRoute.delete("/:id", async (c) => {
  const userAuth = c.get("user");
  const apptId = c.req.param("id");

  const [deleted] = await db
    .delete(appointment)
    .where(and(eq(appointment.id, apptId), eq(appointment.userId, userAuth.id)))
    .returning({ id: appointment.id });

  if (!deleted) return c.json({ error: "Agendamento não encontrado ou sem permissão" }, 404);
  
  return c.json({ ok: true });
});