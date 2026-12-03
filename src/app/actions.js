"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomInt, randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/lib/firebase";
import { hashCode, setSession, clearSession, requireUser, requireAdmin } from "@/lib/session";
import { clearLeaderboardCache } from "@/lib/leaderboard";
import { AVATAR_COLORS, AVATAR_ICONS } from "@/lib/avatar";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // من غير حروف بتتشابه (O/0 و I/1)
const makeCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

// Firestore بيرفض القيم undefined، فبنشيلها قبل الحفظ
const clean = (o) => JSON.parse(JSON.stringify(o));

const QuestionSchema = z
  .object({
    context: z.string().trim().max(2500).optional(), // قطعة أو حالة أو بيانات السؤال معتمد عليها
    text: z.string().trim().min(1).max(1500),
    options: z.array(z.string().trim().min(1).max(500)).min(2).max(6), // صح وغلط = اختيارين
    answer: z.number().int().min(0),
    explanation: z.string().trim().max(500).optional(),
  })
  .refine((q) => q.answer < q.options.length);

const QuizSchema = z.object({
  title: z.string().trim().min(1).max(100),
  type: z.enum(["mcq", "tf"]).optional(),
  questions: z.array(QuestionSchema).min(1).max(50),
});

const FlashSchema = z.object({
  title: z.string().trim().min(1).max(100),
  questions: z
    .array(
      z.object({
        front: z.string().trim().min(1).max(500),
        back: z.string().trim().min(1).max(800),
      })
    )
    .min(1)
    .max(50),
});

export async function login(formData) {
  const code = String(formData.get("code") || "").trim().toUpperCase();
  if (code.length < 6) return { error: "الكود غلط" };
  const admin = (process.env.ADMIN_CODE || "").trim().toUpperCase();
  if (admin && code === admin) {
    await setSession({ uid: "admin", name: "الأدمن", admin: true });
    redirect("/admin");
  }
  const q = await db().collection("users").where("codeHash", "==", hashCode(code)).limit(1).get();
  if (q.empty) return { error: "الكود غلط" };
  const d = q.docs[0];
  await setSession({ uid: d.id, name: d.data().name, admin: false });
  redirect("/");
}

export async function logout() {
  await clearSession();
  redirect("/");
}

export async function createStudent(name) {
  await requireAdmin();
  const n = String(name || "").trim().slice(0, 40);
  if (!n) return { error: "اكتب الاسم" };
  const code = makeCode();
  // بنخزّن الكود نفسه (code) علشان يفضل ظاهر للأدمن، والـ hash هو اللي بيتحقق منه الدخول
  await db()
    .collection("users")
    .doc(randomUUID())
    .set({ name: n, code, codeHash: hashCode(code), createdAt: Date.now() });
  revalidatePath("/admin");
  return { name: n, code };
}

// كود جديد لطالب (مثلًا الطلاب القدام اللي كودهم متخزن hash بس)
export async function regenerateCode(id) {
  await requireAdmin();
  const ref = db().collection("users").doc(String(id));
  const doc = await ref.get();
  if (!doc.exists) return { error: "الطالب مش موجود" };
  const code = makeCode();
  await ref.update({ code, codeHash: hashCode(code) });
  revalidatePath("/admin");
  return { code };
}

export async function deleteStudent(id) {
  await requireAdmin();
  await db().collection("users").doc(String(id)).delete();
  revalidatePath("/admin");
}

/* ───────── البروفايل ───────── */

export async function updateName(name) {
  const u = await requireUser();
  if (u.admin) return { error: "الأدمن مالوش بروفايل" };
  const n = String(name || "").trim().replace(/\s+/g, " ").slice(0, 40);
  if (n.length < 2) return { error: "الاسم لازم يكون حرفين على الأقل" };
  await db().collection("users").doc(u.uid).update({ name: n });
  await setSession({ uid: u.uid, name: n, admin: false }); // علشان الاسم الجديد يظهر في كل الصفحات
  clearLeaderboardCache(); // الاسم بيظهر في المتصدرين
  revalidatePath("/", "layout");
  return { name: n };
}

export async function updateAvatar(av) {
  const u = await requireUser();
  if (u.admin) return { error: "الأدمن مالوش بروفايل" };
  if (!AVATAR_COLORS.includes(av?.color) || !AVATAR_ICONS.includes(av?.icon)) return { error: "اختيار غير صالح" };
  await db().collection("users").doc(u.uid).update({ avatar: { color: av.color, icon: av.icon } });
  revalidatePath("/profile");
  return { ok: true };
}

// بيمسح أي وثايق بتطابق الاستعلام على دفعات
async function wipe(query) {
  for (;;) {
    const snap = await query.limit(400).get();
    if (snap.empty) return;
    const batch = db().batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

// حذف حساب الطالب وكل بياناته نهائيًا (بعد ما يكتب كلمة "حذف" للتأكيد)
export async function deleteMyData(confirmText) {
  const u = await requireUser();
  if (u.admin) return { error: "غير مسموح" };
  if (String(confirmText || "").trim() !== "حذف") return { error: "اكتب كلمة حذف بالظبط للتأكيد" };
  const d = db();
  await wipe(d.collection("quizzes").where("ownerId", "==", u.uid));
  await wipe(d.collection("attempts").where("ownerId", "==", u.uid));
  await wipe(d.collection("usage").where("uid", "==", u.uid));
  await d.collection("users").doc(u.uid).delete(); // آخر حاجة، علشان لو حصل خطأ في النص تقدر تعيد المحاولة
  clearLeaderboardCache(); // نتايجه تتشال من المتصدرين فورًا
  await clearSession();
  redirect("/");
}

/* ───────── الكويزات ───────── */

// بيحفظ كويز عادي (mcq / tf) أو فلاش كاردز (type: "flash")
export async function createQuiz(data) {
  const u = await requireUser();
  if (u.admin) return { error: "الأدمن مش بيعمل كويزات" };

  if (data?.type === "flash") {
    const r = FlashSchema.safeParse(data);
    if (!r.success) return { error: "الفلاش كاردز فيها حاجة ناقصة" };
    const ref = await db()
      .collection("quizzes")
      .add({ ownerId: u.uid, type: "flash", ...clean(r.data), createdAt: Date.now() });
    revalidatePath("/");
    return { id: ref.id };
  }

  const r = QuizSchema.safeParse(data);
  if (!r.success) return { error: "تأكد إن العنوان وكل الأسئلة والاختيارات مكتوبة" };
  const ref = await db()
    .collection("quizzes")
    .add({ ownerId: u.uid, type: "mcq", ...clean(r.data), createdAt: Date.now() });
  revalidatePath("/");
  return { id: ref.id };
}

// التصحيح بيتم على السيرفر، فالطالب ما يقدرش يغيّر درجته من المتصفح
export async function submitAttempt(quizId, answers) {
  const u = await requireUser();
  const doc = await db().collection("quizzes").doc(String(quizId)).get();
  if (!doc.exists || doc.data().ownerId !== u.uid) return { error: "الكويز مش موجود" };
  if (doc.data().type === "flash") return { error: "الفلاش كاردز مفيهاش درجات" };
  const qs = doc.data().questions;
  const a = Array.isArray(answers) ? answers : [];
  const review = qs.map((q, i) => ({
    answer: q.answer,
    explanation: q.explanation || "",
    picked: Number.isInteger(a[i]) ? a[i] : null,
  }));
  const score = review.filter((r) => r.picked === r.answer).length;
  await db().collection("attempts").add({ ownerId: u.uid, quizId: doc.id, score, total: qs.length, at: Date.now() });
  clearLeaderboardCache(); // علشان المتصدرين يتحدّثوا على طول
  return { score, total: qs.length, review };
}