// SanitasCore\SanitasCore.Api\src\routes\professionals.ts
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { professional } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import { getPlan, PLANS } from "../lib/plans.js";
import { withUserLock } from "../lib/limits.js";
import type { AppEnv } from "../types.js";

const body = z.object({ name: z.string().trim().min(1), specialty: z.string().trim().optional() });

export const professionalsRoute = new Hono<AppEnv>()
  .use(authMiddleware)
  .get("/", async (c) => c.json(await db.select().from(professional).where(eq(professional.userId, c.get("user").id))))
  .post("/", zValidator("json", body), async (c) => {
    const userId = c.get("user").id;
    const created = await withUserLock(userId, async (tx) => {
      // O dono da conta conta como 1 profissional
      const total = 1 + (await tx.$count(professional, eq(professional.userId, userId)));
      if (total >= PLANS[await getPlan(userId, tx)].professionals) return null;
      const [row] = await tx.insert(professional).values({ ...c.req.valid("json"), userId }).returning();
      return row;
    });
    return created ? c.json(created, 201) : c.json({ error: "Limite de profissionais do seu plano atingido." }, 403);
  })
  .delete("/:id", zValidator("param", z.object({ id: z.uuid() })), async (c) => {
    await db.delete(professional)
      .where(and(eq(professional.id, c.req.valid("param").id), eq(professional.userId, c.get("user").id)));
    return c.body(null, 204);
  });
