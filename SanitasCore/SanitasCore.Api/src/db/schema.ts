// SanitasCore.Api\src\db\schema.ts

import {
  pgTable,
  varchar,
  text,
  boolean,
  timestamp,
  integer,
  numeric,
  uuid,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const accountTypeEnum = pgEnum("account_type", ["PROFISSIONAL", "CLINICA"]);


// ==========================================
// Enums
// ==========================================
export const planEnum = pgEnum("plan", ["ESSENCIAL", "PROFESSIONAL", "CLINICA"]);

// ==========================================
// Tabelas de Autenticação (Better Auth Defaults)
// ==========================================
export const user = pgTable("user", {
  id: varchar("id", { length: 255 }).primaryKey(), // Better Auth usa string por padrão
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 255 }).unique().notNull(),
  emailVerified: boolean("email_verified").default(false), // Better Auth usa boolean
  image: varchar("image", { length: 255 }),
  accountType: accountTypeEnum("account_type").default("PROFISSIONAL").notNull(),
  specialty: varchar("specialty", { length: 255 }),
  
  // Campos personalizados da Clínica
  address: text("address").default(""),
  phone: varchar("phone", { length: 50 }).default(""),
  status: boolean("status").default(true), // Indicativo se a clínica está aberta ou fechada
  timeZone: varchar("time_zone", { length: 100 }),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),

  times: text("times").array(), // Armazena ["08:00", "09:00", etc]

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const session = pgTable("session", {
  id: varchar("id", { length: 255 }).primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => user.id, { onDelete: "cascade" }),
  token: varchar("token", { length: 255 }).unique().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  ipAddress: varchar("ip_address", { length: 255 }),
  userAgent: varchar("user_agent", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const account = pgTable("account", {
  id: varchar("id", { length: 255 }).primaryKey(),
  accountId: varchar("account_id", { length: 255 }).notNull(),
  providerId: varchar("provider_id", { length: 255 }).notNull(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  expiresAt: timestamp("expires_at"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: varchar("password", { length: 255 }), // Usado se habilitar login por email/senha no Better Auth
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const verification = pgTable("verification", {
  id: varchar("id", { length: 255 }).primaryKey(),
  identifier: varchar("identifier", { length: 255 }).notNull(),
  value: varchar("value", { length: 255 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const professional = pgTable("professional", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  specialty: varchar("specialty", { length: 255 }),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ==========================================
// Tabelas da Aplicação
// ==========================================
export const subscription = pgTable("subscription", {
  id: uuid("id").defaultRandom().primaryKey(),
  status: varchar("status", { length: 50 }).notNull(), // ex: 'active', 'canceled'
  plan: planEnum("plan").notNull(),
  priceId: varchar("price_id", { length: 255 }).notNull(), // ID do preço no Stripe
  
  userId: varchar("user_id", { length: 255 }).unique().notNull().references(() => user.id, { onDelete: "cascade" }),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
});

export const service = pgTable("service", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(), 
  duration: integer("duration").notNull(), // Duração em minutos
  status: boolean("status").default(true),

  userId: varchar("user_id", { length: 255 }).notNull().references(() => user.id, { onDelete: "cascade" }),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const appointment = pgTable("appointment", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(), // Nome do paciente
  email: varchar("email", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 50 }).notNull(),
  appointmentDate: timestamp("appointment_date").notNull(), // Data do agendamento
  time: varchar("time", { length: 50 }).notNull(), // Horário escolhido (ex: "14:00")

  serviceId: uuid("service_id").notNull().references(() => service.id, { onDelete: "cascade" }),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => user.id, { onDelete: "cascade" }),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  professionalId: uuid("professional_id").references(() => professional.id, { onDelete: "cascade" }),
});

export const reminder = pgTable("reminder", {
  id: uuid("id").defaultRandom().primaryKey(),
  description: text("description").notNull(),

  userId: varchar("user_id", { length: 255 }).notNull().references(() => user.id, { onDelete: "cascade" }),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ==========================================
// Relações (Drizzle Relations)
// ==========================================
export const userRelations = relations(user, ({ one, many }) => ({
  subscription: one(subscription, {
    fields: [user.id],
    references: [subscription.userId],
  }),
  services: many(service),
  appointments: many(appointment),
  reminders: many(reminder),
  sessions: many(session),
  accounts: many(account),
}));

export const subscriptionRelations = relations(subscription, ({ one }) => ({
  user: one(user, {
    fields: [subscription.userId],
    references: [user.id],
  }),
}));

export const serviceRelations = relations(service, ({ one, many }) => ({
  user: one(user, {
    fields: [service.userId],
    references: [user.id],
  }),
  appointments: many(appointment),
}));

export const appointmentRelations = relations(appointment, ({ one }) => ({
  user: one(user, {
    fields: [appointment.userId],
    references: [user.id],
  }),
  service: one(service, {
    fields: [appointment.serviceId],
    references: [service.id],
  }),
}));

export const reminderRelations = relations(reminder, ({ one }) => ({
  user: one(user, {
    fields: [reminder.userId],
    references: [user.id],
  }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));
