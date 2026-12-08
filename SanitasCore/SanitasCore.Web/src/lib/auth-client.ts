// SanitasCore.Web/src/lib/auth-client.ts
import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3001",
  fetchOptions: { credentials: "include" },
  plugins: [
    inferAdditionalFields({
      user: {
        accountType: { type: "string", required: true },
        specialty: { type: "string", required: false },
        address: { type: "string", required: false },
        phone: { type: "string", required: false },
        timeZone: { type: "string", required: false },
        status: { type: "boolean", required: false },
        times: { type: "string[]", required: false },
      },
    }),
  ],
});

export const { useSession, signIn, signUp, signOut } = authClient;