// SanitasCore\SanitasCore.Api\src\routes\subscription.ts
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { authMiddleware } from "../middlewares/auth.js";
import { getPlan } from "../lib/plans.js";
import { getCustomerId, isLive, PRICES, stripe, syncSubscription } from "../lib/stripe.js";
import type { AppEnv } from "../types.js";

const web = process.env.FRONTEND_URL ?? "http://localhost:5173";

async function currentStripeSub(customer: string) {
  const list = await stripe.subscriptions.list({ customer, limit: 20 });
  return list.data.find(isLive);
}

export const subscriptionRoute = new Hono<AppEnv>()
  .use(authMiddleware)
  .get("/", async (c) => {
    const userId = c.get("user").id;
    const sub = await currentStripeSub(await getCustomerId(userId));
    return c.json({ plan: await getPlan(userId), cancelAtPeriodEnd: sub?.cancel_at_period_end ?? false });
  })
  .post("/", zValidator("json", z.object({ plan: z.enum(["ESSENCIAL", "PROFESSIONAL", "CLINICA"]) })), async (c) => {
    const userId = c.get("user").id;
    const { plan } = c.req.valid("json");
    const customer = await getCustomerId(userId);
    const sub = await currentStripeSub(customer);

    // Voltar ao grátis: cancela no fim do período já pago
    if (plan === "ESSENCIAL") {
      if (sub) await stripe.subscriptions.update(sub.id, { cancel_at_period_end: true });
      return c.json({ message: sub ? "Seu plano pago termina no fim do período." : "Você está no Essencial." });
    }

    // Primeira assinatura: página de pagamento do Stripe
    if (!sub) {
      const open = await stripe.checkout.sessions.list({ customer, status: "open" });
      await Promise.all(open.data.map((s) => stripe.checkout.sessions.expire(s.id)));
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer,
        line_items: [{ price: PRICES[plan], quantity: 1 }],
        subscription_data: { metadata: { userId } },
        success_url: `${web}/planos?sucesso=1`,
        cancel_url: `${web}/planos`,
      });
      return c.json({ url: session.url });
    }

    // Já assina: troca o preço com cobrança proporcional
    if (sub.cancel_at_period_end) await stripe.subscriptions.update(sub.id, { cancel_at_period_end: false });
    const item = sub.items.data[0]!;
    if (item.price.id !== PRICES[plan]) {
      const updated = await stripe.subscriptions.update(sub.id, {
        items: [{ id: item.id, price: PRICES[plan] }],
        proration_behavior: "always_invoice",
        payment_behavior: "pending_if_incomplete",
        expand: ["latest_invoice"],
      });
      const invoice = updated.latest_invoice;
      if (updated.pending_update && invoice && typeof invoice !== "string") {
        return c.json({ url: invoice.hosted_invoice_url });
      }
    }
    await syncSubscription(sub.id);
    return c.json({ message: "Plano atualizado." });
  });
