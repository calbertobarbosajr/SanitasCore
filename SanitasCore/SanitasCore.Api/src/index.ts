import { serve } from "@hono/node-server";
import { Hono } from "hono";

const app = new Hono();
const PORT = 3001;

app.get("/", (c) => {
    return c.text("Hello World!");
});

app.get("/health", (c) => {
    return c.json({
        status: "healthy"
    });
});

app.get("/ready", async (c) => {
    return c.json({
        status: "ready"
    });
});

export default app;

serve(
    {
        fetch: app.fetch,
        port: PORT
    },
    () => {
        console.log(`API iniciada na porta ${PORT}.`);
    }
);