// SanitasCore.Api\src\routes\profile.ts
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { db } from "../db/index.js";
import { user } from "../db/schema.js";
import { authMiddleware } from "../middlewares/auth.js";
import type { AppEnv } from "../types.js";

const DIR = path.resolve("uploads/avatars"); // relativo à pasta SanitasCore.Api
const BASE_URL = process.env.BETTER_AUTH_URL ?? "http://localhost:3001";
const MAX = 2 * 1024 * 1024;

// Confere os primeiros bytes: o tipo informado pelo navegador pode ser falsificado
function extension(buf: Buffer) {
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  return null;
}

export const profileRoute = new Hono<AppEnv>()
  .use(authMiddleware)
  .post(
    "/avatar",
    bodyLimit({ maxSize: MAX + 100_000, onError: (c) => c.json({ error: "A imagem deve ter até 2 MB." }, 413) }),
    async (c) => {
      const { file } = await c.req.parseBody();
      if (!(file instanceof File) || file.size > MAX) {
        return c.json({ error: "Envie uma imagem de até 2 MB." }, 400);
      }
      const buf = Buffer.from(await file.arrayBuffer());
      const ext = extension(buf);
      if (!ext) return c.json({ error: "Use uma imagem JPG ou PNG." }, 400);

      const userId = c.get("user").id;
      const [current] = await db.select({ image: user.image }).from(user).where(eq(user.id, userId));

      // Nome gerado no servidor; muda a cada envio, evitando cache antigo
      const filename = `${randomUUID()}.${ext}`;
      await mkdir(DIR, { recursive: true });
      await writeFile(path.join(DIR, filename), buf);

      const image = `${BASE_URL}/uploads/avatars/${filename}`;
      await db.update(user).set({ image, updatedAt: new Date() }).where(eq(user.id, userId));

      // Apaga a foto anterior, se era um upload nosso
      if (current?.image?.startsWith(`${BASE_URL}/uploads/avatars/`)) {
        await unlink(path.join(DIR, path.basename(current.image))).catch(() => {});
      }
      return c.json({ image });
    },
  );
