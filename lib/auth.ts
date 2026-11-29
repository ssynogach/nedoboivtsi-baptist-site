import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { admins } from "@/db/schema";

export type AdminRole = "owner" | "pastor" | "editor" | "prayer";

export type AdminSession = {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  canManageContent: boolean;
  canManageAdmins: boolean;
  canViewPrayer: boolean;
};

const OWNER_EMAIL = "sashatopcik333@gmail.com";

function normalizeEmail(value: string | null | undefined) {
  return (value ?? "").trim().toLowerCase();
}

async function cloudflareAccessEmail(requestHeaders: Headers) {
  const token = requestHeaders.get("cf-access-jwt-assertion");
  const teamDomain = env.CF_ACCESS_TEAM_DOMAIN?.trim();
  const audience = env.CF_ACCESS_AUD?.trim();
  if (!token || !teamDomain || !audience) return null;

  const issuer = `https://${teamDomain}.cloudflareaccess.com`;
  const jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
  const { payload } = await jwtVerify(token, jwks, { issuer, audience });
  return normalizeEmail(typeof payload.email === "string" ? payload.email : null);
}

async function authenticatedEmail(requestHeaders: Headers) {
  if (env.AUTH_MODE === "cloudflare") {
    try {
      return await cloudflareAccessEmail(requestHeaders);
    } catch {
      return null;
    }
  }

  const sitesEmail = normalizeEmail(requestHeaders.get("oai-authenticated-user-email"));
  if (sitesEmail) return sitesEmail;

  if (process.env.NODE_ENV !== "production") {
    return normalizeEmail(env.OWNER_EMAIL || OWNER_EMAIL);
  }

  return null;
}

function toSession(row: typeof admins.$inferSelect): AdminSession {
  const canManageContent = row.role === "owner" || row.role === "pastor" || row.role === "editor";
  return {
    id: row.id,
    email: row.email,
    name: row.name || row.email,
    role: row.role,
    canManageContent,
    canManageAdmins: row.role === "owner",
    canViewPrayer: true,
  };
}

export async function getAdminSession(requestHeaders: Headers): Promise<AdminSession | null> {
  const email = await authenticatedEmail(requestHeaders);
  if (!email) return null;

  const db = getDb();
  let [row] = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
  const configuredOwner = normalizeEmail(env.OWNER_EMAIL || OWNER_EMAIL);
  if (!row && email === configuredOwner) {
    const id = crypto.randomUUID();
    await db.insert(admins).values({
      id,
      email,
      name: "Alex Synogach",
      role: "owner",
      active: true,
    });
    [row] = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
  }
  if (!row || !row.active) return null;
  return toSession(row);
}

export async function getPageAdminSession() {
  const requestHeaders = await headers();
  return getAdminSession(new Headers(requestHeaders));
}

export function requirePermission(session: AdminSession | null, permission: "content" | "admins" | "prayer") {
  if (!session) return false;
  if (permission === "content") return session.canManageContent;
  if (permission === "admins") return session.canManageAdmins;
  return session.canViewPrayer;
}
