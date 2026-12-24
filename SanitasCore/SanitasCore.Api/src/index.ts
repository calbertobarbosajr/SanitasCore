// SanitasCore.Api\src\index.ts
import "./env.js";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { auth } from "./lib/auth.js";
import { authMiddleware } from "./middlewares/auth.js";
import { cors } from "hono/cors";
import { appointmentsRoute } from "./routes/appointments.js";
import { remindersRoute } from "./routes/reminders.js";
import { servicesRoute } from "./routes/services.js";
import "./env.js";
import { professionalsRoute } from "./routes/professionals.js";
import { publicRoute } from "./routes/public.js";
import { subscriptionRoute } from "./routes/subscription.js";
import { webhookRoute } from "./routes/webhook.js";
import { serveStatic } from "@hono/node-server/serve-static";
import { profileRoute } from "./routes/profile.js";

//import { avatarRoute } from "./routes/avatar.js";

const port = 3001;

const app = new Hono<{
  Variables: {
    user: any;
    session: any;
  };
}>();

app.use(
  "/api/*",
  cors({
    origin: process.env.FRONTEND_URL ?? "http://localhost:5173",
    credentials: true,
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
app.route("/api/stripe/webhook", webhookRoute);
app.route("/api/public", publicRoute);
app.route("/api/subscription", subscriptionRoute);
app.route("/api/services", servicesRoute);
app.route("/api/professionals", professionalsRoute);
app.route("/api/reminders", remindersRoute);
app.route("/api/appointments", appointmentsRoute);

app.route("/api/services", servicesRoute);
app.route("/api/reminders", remindersRoute);
app.route("/api/appointments", appointmentsRoute);



//app.route("/api/profile/avatar", avatarRoute);
app.use("/uploads/*", serveStatic({ root: "./" }));
app.route("/api/profile", profileRoute);




app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Erro interno" }, 500);
});



// --- Rotas do Better Auth ---
app.all("/api/auth/*", (c) => auth.handler(c.req.raw));

// --- Rotas Públicas ---
app.get("/", (c) => {
  return c.json({ message: "API SanitasCore está no ar!" });
});

// --- Rotas Protegidas ---

// 1. Rota Dashboard (para testar o middleware)
app.get("/dashboard", authMiddleware, (c) => {
  const user = c.get("user");
  return c.json({
    message: "✅ Acesso permitido! Você está em uma rota protegida.",
    user: {
      id: user.id,
      name: user.name,
      email: user.email
    }
  });
});

// 2. Rota para checar a sessão explicitamente (opcional, mas ótimo para testes)
app.get("/api/me", authMiddleware, (c) => {
  const user = c.get("user");
  const session = c.get("session");
  return c.json({ user, session });
});

console.log(`Servidor rodando em http://localhost:${port}`);
serve({ fetch: app.fetch, port });