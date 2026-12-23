// SanitasCore\SanitasCore.Api\src\lib\limits.ts
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { user } from "../db/schema.js";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Trava a linha do usuário: duas requisições simultâneas não furam o limite. */
export function withUserLock<T>(userId: string, fn: (tx: Tx) => Promise<T>) {
  return db.transaction(async (tx) => {
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
    return fn(tx);
  });
}
