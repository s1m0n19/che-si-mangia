import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/data/db";
import * as schema from "@/data/schema";
import { emailAutorizzata } from "./autorizzazione";

const NON_AUTORIZZATO = {
  error: "account_non_autorizzato",
  error_description: "Questo account non è autorizzato ad accedere.",
};

/** Configurazione del login (ARCHITETTURA §4.5): solo Google, un solo account. */
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  user: {
    // Controllo principale: chiamato prima di creare l'utente e a ogni accesso
    // con Google, con l'indirizzo fresco fornito da Google.
    validateUserInfo: ({ user }) => {
      if (!emailAutorizzata(user.email, process.env.ALLOWED_EMAIL)) return NON_AUTORIZZATO;
      if (user.emailVerified === false) return NON_AUTORIZZATO;
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Rete di sicurezza: nessuna sessione per utenti non autorizzati.
        before: async (session) => {
          const utente = await db.query.user.findFirst({
            where: (u, { eq }) => eq(u.id, session.userId),
            columns: { email: true },
          });
          if (!emailAutorizzata(utente?.email, process.env.ALLOWED_EMAIL)) return false;
        },
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 180, // 6 mesi: sessione lunga su ogni dispositivo
    updateAge: 60 * 60 * 24 * 7, // rinnovata al massimo una volta a settimana
  },
  plugins: [nextCookies()],
});
