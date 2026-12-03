import { NextResponse } from "next/server";
import { getUser } from "@/lib/session";
import { db } from "@/lib/firebase";
import { fileToText } from "@/lib/extract";
import { generateQuestions, sample } from "@/lib/ai";

export const maxDuration = 60;

const MAX_FILE = 4 * 1024 * 1024;
const DAILY = Number(process.env.DAILY_AI_LIMIT || 3);
const MAX_CHARS = Number(process.env.AI_MAX_CHARS || 14000);

const fail = (error, status) => NextResponse.json({ error }, { status });
const ref = (uid) => db().collection("usage").doc(`${uid}_${new Date().toISOString().slice(0, 10)}`);

// بنحجز محاولة من الحد اليومي قبل ما نكلّم الـ AI، وبنرجّعها لو فشل
async function takeQuota(uid) {
  const r = ref(uid);
  return db().runTransaction(async (t) => {
    const n = (await t.get(r)).data()?.count || 0;
    if (n >= DAILY) return false;
    t.set(r, { count: n + 1, uid });
    return true;
  });
}
async function giveBack(uid) {
  const r = ref(uid);
  await db().runTransaction(async (t) => {
    const n = (await t.get(r)).data()?.count || 0;
    t.set(r, { count: Math.max(0, n - 1), uid });
  });
}

export async function POST(req) {
  const user = await getUser();
  if (!user || user.admin) return fail("غير مسموح", 401);

  let form;
  try {
    form = await req.formData();
  } catch {
    return fail("الطلب مش مفهوم", 400);
  }
  const file = form.get("file");
  const count = Math.min(20, Math.max(3, parseInt(form.get("count"), 10) || 10));
  const type = ["mcq", "tf", "flash"].includes(form.get("type")) ? form.get("type") : "mcq";
  if (!file || typeof file === "string" || !file.size) return fail("اختار ملف الأول", 400);
  if (file.size > MAX_FILE) return fail("الملف أكبر من 4 ميجا", 400);

  let text;
  try {
    text = await fileToText(file);
  } catch (e) {
    console.error("extract failed:", e);
    return fail(e.user ? e.message : "مقدرتش أقرا الملف. جرّب ملف تاني.", 400);
  }

  if (!(await takeQuota(user.uid))) return fail(`وصلت للحد اليومي (${DAILY} مرات). جرّب بكره.`, 429);

  try {
    return NextResponse.json(await generateQuestions(sample(text, MAX_CHARS), count, type));
  } catch (e) {
    console.error("ai failed:", e);
    await giveBack(user.uid);
    return fail(e.message, 502);
  }
}