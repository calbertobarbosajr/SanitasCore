// SanitasCore.Api\src\routes\reminders.ts
import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "../db/index.js";
import { reminder } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import type { AppEnv } from "../types.js";

export const remindersRoute = new Hono<AppEnv>();
remindersRoute.use("*", authMiddleware);

remindersRoute.get("/", async (c) => {
  const user = c.get("user");
  return c.json(
    await db.select().from(reminder).where(eq(reminder.userId, user.id)).orderBy(desc(reminder.createdAt))
  );
});

remindersRoute.post("/", zValidator("json", z.object({ description: z.string().trim().min(1) })), async (c) => {
  const user = c.get("user");
  const { description } = c.req.valid("json");
  const [created] = await db.insert(reminder).values({ description, userId: user.id }).returning();
  return c.json(created, 201);
});

remindersRoute.delete("/:id", async (c) => {
  const user = c.get("user");
  await db.delete(reminder).where(and(eq(reminder.id, c.req.param("id")), eq(reminder.userId, user.id)));
  return c.json({ ok: true });
});