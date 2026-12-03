import { cookies } from "next/headers";
import { createHmac, createHash, timingSafeEqual } from "crypto";
import { db } from "./firebase";

const secret = () => process.env.SESSION_SECRET || "";
const sign = (p) => createHmac("sha256", secret()).update(p).digest("base64url");
const DAY = 86400;

export const hashCode = (c) => createHash("sha256").update(c + secret()).digest("hex");

export async function setSession(user) {
  const p = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + 30 * DAY * 1000 })).toString("base64url");
  (await cookies()).set("sid", `${p}.${sign(p)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * DAY,
  });
}

export async function clearSession() {
  (await cookies()).delete("sid");
}

// بيرجّع المستخدم الحالي، وبيتأكد إن حسابه لسه موجود (لو الأدمن مسحه بيتقفل عليه فورًا)
export async function getUser() {
  const v = (await cookies()).get("sid")?.value;
  if (!v) return null;
  const [p, s] = v.split(".");
  if (!p || !s) return null;
  const good = sign(p);
  if (s.length !== good.length || !timingSafeEqual(Buffer.from(s), Buffer.from(good))) return null;
  let u;
  try {
    u = JSON.parse(Buffer.from(p, "base64url").toString());
  } catch (e) {
    return null;
  }
  if (!u || u.exp < Date.now()) return null;
  if (!u.admin && !(await db().collection("users").doc(u.uid).get()).exists) return null;
  return u;
}

export async function requireUser() {
  const u = await getUser();
  if (!u) throw new Error("غير مسموح");
  return u;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (!u.admin) throw new Error("غير مسموح");
  return u;
}
