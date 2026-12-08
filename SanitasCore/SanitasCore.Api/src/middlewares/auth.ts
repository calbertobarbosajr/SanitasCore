// SanitasCore.Api\src\middlewares\auth.ts
import { createMiddleware } from "hono/factory";
import { auth } from "../lib/auth.js"; 

// Este middleware será executado ANTES de qualquer rota que o utilizar
export const authMiddleware = createMiddleware(async (c, next) => {
    // 1. Pega o cabeçalho da requisição (que contém o Cookie de Sessão)
    const headers = c.req.raw.headers;

    const session = await auth.api.getSession({ headers: c.req.raw.headers });

    if (!session) {
        return c.json({ error: "Não autenticado" }, 401);
    }

    // 4. Se a sessão for válida, "anexamos" os dados do usuário ao contexto do Hono (c)
    // Isso permite que a rota final acesse esses dados facilmente
    c.set("user", session.user);
    c.set("session", session.session);

    // 5. Continua para a próxima função (a rota em si)
    await next();
});
