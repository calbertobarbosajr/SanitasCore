// SanitasCore.Api\src\routes\reminders.ts
import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db/index.js";
import { reminder } from "../db/schema.js";
import { authMiddleware, requireReminders } from "../middlewares/auth.js";
import type { AppEnv } from "../types.js";

export const remindersRoute = new Hono<AppEnv>();
// Exige login e um plano com lembretes (Profissional ou Clínica)
remindersRoute.use("*", authMiddleware, requireReminders);

const validBody = zValidator(
  "json",
  z.object({
    description: z.string().trim().min(1, "Escreva o lembrete.").max(500, "Máximo de 500 caracteres."),
  }),
  (result, c) => {
    if (!result.success) return c.json({ error: result.error.issues[0]?.message ?? "Dados inválidos" }, 400);
  },
);

const validId = zValidator("param", z.object({ id: z.uuid() }), (result, c) => {
  if (!result.success) return c.json({ error: "Lembrete não encontrado" }, 404);
});

// GET /api/reminders (mais recentes primeiro)
remindersRoute.get("/", async (c) => {
  const rows = await db
    .select()
    .from(reminder)
    .where(eq(reminder.userId, c.get("user").id))
    .orderBy(desc(reminder.createdAt));
  return c.json(rows);
});

// POST /api/reminders
remindersRoute.post("/", validBody, async (c) => {
  const { description } = c.req.valid("json");
  const [created] = await db.insert(reminder).values({ description, userId: c.get("user").id }).returning();
  return c.json(created, 201);
});

// DELETE /api/reminders/:id
remindersRoute.delete("/:id", validId, async (c) => {
  const [deleted] = await db
    .delete(reminder)
    .where(and(eq(reminder.id, c.req.valid("param").id), eq(reminder.userId, c.get("user").id)))
    .returning({ id: reminder.id });
  if (!deleted) return c.json({ error: "Lembrete não encontrado" }, 404);
  return c.json({ ok: true });
});