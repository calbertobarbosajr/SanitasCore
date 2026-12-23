// SanitasCore\SanitasCore.Api\src\lib\stripe.ts
import "../env.js";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { subscription, user } from "../db/schema.js";
import type { Plan } from "./plans.js";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export const PRICES: Record<Exclude<Plan, "ESSENCIAL">, string> = {
  PROFESSIONAL: process.env.STRIPE_PRICE_PROFESSIONAL!,
  CLINICA: process.env.STRIPE_PRICE_CLINICA!,
};

export const isLive = (s: Stripe.Subscription) => !["canceled", "incomplete", "incomplete_expired"].includes(s.status);

export async function getCustomerId(userId: string) {
  const [u] = await db.select().from(user).where(eq(user.id, userId));
  if (!u) throw new Error("Usuário não encontrado");
  if (u.stripeCustomerId) return u.stripeCustomerId;
  const customer = await stripe.customers.create(
    { email: u.email, metadata: { userId } }, { idempotencyKey: `customer-${userId}` });
  await db.update(user).set({ stripeCustomerId: customer.id }).where(eq(user.id, userId));
  return customer.id;
}

/** Copia o estado atual do Stripe para o banco (independe da ordem dos webhooks). */
export async function syncSubscription(subscriptionId: string) {
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const userId = sub.metadata.userId;
  if (!userId) return;
  const [row] = await db.select().from(subscription).where(eq(subscription.userId, userId));

  if (sub.status === "canceled" || sub.status === "incomplete_expired") {
    if (row?.stripeSubscriptionId !== sub.id) return;
    await db.update(subscription)
      .set({ plan: "ESSENCIAL", status: "active", priceId: "free", stripeSubscriptionId: null, updatedAt: new Date() })
      .where(eq(subscription.userId, userId));
    return;
  }
  if (sub.status === "incomplete") return;

  const priceId = sub.items.data[0]?.price.id;
  const plan = (Object.keys(PRICES) as (keyof typeof PRICES)[]).find((p) => PRICES[p] === priceId);
  if (!priceId || !plan) return;
  const values = { plan, priceId, status: sub.status, stripeSubscriptionId: sub.id, updatedAt: new Date() };
  await db.insert(subscription).values({ userId, ...values })
    .onConflictDoUpdate({ target: subscription.userId, set: values });
}
