// SanitasCore.Api\src\middlewares\auth.ts
import { createMiddleware } from "hono/factory";
import { auth } from "../lib/auth.js";
import { getPlan, PLANS } from "../lib/plans.js";
import type { AppEnv } from "../types.js";

export const authMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Não autenticado" }, 401);
  c.set("user", session.user);
  c.set("session", session.session);
  await next();
});

export const requireReminders = createMiddleware<AppEnv>(async (c, next) => {
  if (!PLANS[await getPlan(c.get("user").id)].reminders) {
    return c.json({ error: "Lembretes exigem o plano Profissional ou Clínica." }, 403);
  }
  await next();
});