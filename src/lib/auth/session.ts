import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";

const COOKIE = "dh_session";
const authSecret = process.env.AUTH_SECRET ?? (process.env.NODE_ENV === "production" ? "" : "decorhaus-local-demo-secret");
const secret = new TextEncoder().encode(authSecret);

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
};

export async function createSession(user: SessionUser) {
  if (!authSecret) throw new Error("AUTH_SECRET is not configured");
  const token = await new SignJWT({ email: user.email, name: user.name, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 60 * 60,
  });
}

export async function getSession(): Promise<SessionUser | null> {
  if (!authSecret) return null;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.role !== "string") return null;
    return {
      id: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : payload.email,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function requireCustomer(): Promise<SessionUser> {
  const session = await getSession();
  if (!session || session.role !== "CUSTOMER") redirect("/portal");
  return session;
}

export async function requireStaff(): Promise<SessionUser> {
  const session = await getSession();
  if (!session || session.role === "CUSTOMER") redirect("/admin/login");
  return session;
}

export async function requireOwner(): Promise<SessionUser> {
  const session = await requireStaff();
  if (session.role !== "OWNER") redirect("/admin");
  return session;
}
