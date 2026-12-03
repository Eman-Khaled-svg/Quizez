import { db } from "@/lib/firebase";

const DAY = 86400000;
const POINTS_PER_CORRECT = 10; // النقاط = 10 لكل إجابة صح في أول محاولة لكل كويز
const TTL = 60_000; // بنحفظ الحساب دقيقة علشان ما نقراش كل المحاولات في كل زيارة
const cache = new Map(); // range -> { at, rows }

// اليوم بتوقيت القاهرة (YYYY-MM-DD)
const dayKey = (ts) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(ts);
const dayNum = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / DAY;
};

// كام يوم ورا بعض الطالب حلّ فيهم (أي محاولة)، لحد النهارده أو إمبارح
function streakOf(times) {
  const days = new Set(times.map((t) => dayNum(dayKey(t))));
  const today = dayNum(dayKey(Date.now()));
  let d = days.has(today) ? today : today - 1;
  let n = 0;
  while (days.has(d)) {
    n++;
    d--;
  }
  return n;
}

async function compute(range) {
  const [att, usr] = await Promise.all([db().collection("attempts").get(), db().collection("users").get()]);
  const names = new Map(usr.docs.map((d) => [d.id, d.data().name || "طالب"]));

  const attempts = att.docs
    .map((d) => d.data())
    .filter((a) => names.has(a.ownerId) && a.total > 0) // الطلاب اللي لسه موجودين بس
    .sort((a, b) => a.at - b.at);

  const timesByUser = new Map();
  const seen = new Set();
  const firsts = []; // أول محاولة بس لكل طالب في كل كويز
  for (const a of attempts) {
    if (!timesByUser.has(a.ownerId)) timesByUser.set(a.ownerId, []);
    timesByUser.get(a.ownerId).push(a.at);
    const k = `${a.ownerId}:${a.quizId}`;
    if (!seen.has(k)) {
      seen.add(k);
      firsts.push(a);
    }
  }

  const since = range === "week" ? Date.now() - 7 * DAY : 0;
  const byUser = new Map();
  for (const a of firsts) {
    if (a.at < since) continue;
    const r = byUser.get(a.ownerId) || {
      uid: a.ownerId,
      name: names.get(a.ownerId),
      correct: 0,
      total: 0,
      quizzes: 0,
      perfect: 0,
    };
    r.correct += a.score;
    r.total += a.total;
    r.quizzes += 1;
    if (a.score === a.total && a.total >= 5) r.perfect += 1; // درجة كاملة في كويز 5 أسئلة أو أكتر
    byUser.set(a.ownerId, r);
  }

  return [...byUser.values()]
    .map((r) => ({
      ...r,
      points: r.correct * POINTS_PER_CORRECT,
      accuracy: Math.round((r.correct / r.total) * 100),
      streak: streakOf(timesByUser.get(r.uid) || []),
    }))
    .sort((a, b) => b.points - a.points || b.accuracy - a.accuracy || b.quizzes - a.quizzes || a.name.localeCompare(b.name, "ar"))
    .slice(0, 100);
}

// range: "week" (آخر 7 أيام) أو "all"
export async function getLeaderboard(range = "week") {
  const hit = cache.get(range);
  if (hit && Date.now() - hit.at < TTL) return hit.rows;
  const rows = await compute(range);
  cache.set(range, { at: Date.now(), rows });
  return rows;
}

// بتتنده بعد كل محاولة جديدة علشان الترتيب يتحدّث على طول
export function clearLeaderboardCache() {
  cache.clear();
}