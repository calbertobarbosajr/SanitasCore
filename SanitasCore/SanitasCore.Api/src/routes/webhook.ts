// SanitasCore\SanitasCore.Api\src\routes\webhook.ts
import { Hono } from "hono";
import { stripe, syncSubscription } from "../lib/stripe.js";

export const webhookRoute = new Hono().post("/", async (c) => {
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      await c.req.text(), c.req.header("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return c.json({ error: "Assinatura inválida" }, 400);
  }
  // Erros aqui viram 500 e o Stripe reenvia o evento
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object.id);
  }
  return c.json({ received: true });
});
