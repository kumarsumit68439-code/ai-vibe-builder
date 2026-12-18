import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

// Simple in-memory user store for email/password (MVP).
// For production: replace with a real database (Supabase / Neon / Mongo).
const users: { id: string; email: string; name: string; passwordHash: string }[] = [];

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
    Credentials({
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        action: { label: "Action", type: "text" },
        name: { label: "Name", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = String(credentials.email).toLowerCase().trim();
        const password = String(credentials.password);
        const action = String(credentials.action || "login");
        const name = String(credentials.name || email.split("@")[0]);

        if (action === "register") {
          const exists = users.find((u) => u.email === email);
          if (exists) throw new Error("User already exists");
          const passwordHash = await bcrypt.hash(password, 10);
          const user = {
            id: crypto.randomUUID(),
            email,
            name,
            passwordHash,
          };
          users.push(user);
          return { id: user.id, email: user.email, name: user.name };
        }

        const user = users.find((u) => u.email === email);
        if (!user) return null;
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        (session.user as any).id = token.id as string;
      }
      return session;
    },
  },
  trustHost: true,
});
