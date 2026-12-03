import { db } from "./firebase";
import { AVATAR_COLORS, AVATAR_ICONS, DEFAULT_AVATAR } from "./avatar";

const TZ = "Africa/Cairo";
const day = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
const shift = (iso, n) => {
  const t = new Date(iso + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
};

// عدد الأيام المتتالية اللي حليت فيها كويز (لو لسه ما حليتش النهارده، بنبدأ العد من إمبارح)
function streakOf(times) {
  const days = new Set(times.map(day));
  let cur = day(Date.now());
  if (!days.has(cur)) cur = shift(cur, -1);
  let n = 0;
  while (days.has(cur)) {
    n++;
    cur = shift(cur, -1);
  }
  return n;
}

const BADGES = [
  { id: "first", icon: "fa-seedling", color: "#26890c", label: "البداية", hint: "اعمل أول كويز", on: (s) => s.created >= 1 },
  { id: "solver", icon: "fa-pencil", color: "#1368ce", label: "أول حل", hint: "حلّ أول كويز", on: (s) => s.tries >= 1 },
  { id: "perfect", icon: "fa-star", color: "#d89e00", label: "درجة كاملة", hint: "خد 100% في كويز", on: (s) => s.perfect >= 1 },
  { id: "streak", icon: "fa-fire", color: "#e21b3c", label: "3 أيام ورا بعض", hint: "حلّ كويز 3 أيام ورا بعض", on: (s) => s.streak >= 3 },
  { id: "ace", icon: "fa-bullseye", color: "#c026d3", label: "متفوق", hint: "متوسط 80% أو أكتر بعد 5 محاولات", on: (s) => s.tries >= 5 && s.avg >= 80 },
  { id: "library", icon: "fa-layer-group", color: "#0f766e", label: "صاحب مكتبة", hint: "اعمل 5 كويزات", on: (s) => s.created >= 5 },
  { id: "ten", icon: "fa-book", color: "#46178f", label: "10 كويزات", hint: "حلّ 10 كويزات مختلفة", on: (s) => s.solved >= 10 },
];

export async function getProfile(uid) {
  const [u, qs, at] = await Promise.all([
    db().collection("users").doc(uid).get(),
    db().collection("quizzes").where("ownerId", "==", uid).select("title").get(),
    db().collection("attempts").where("ownerId", "==", uid).select("quizId", "score", "total", "at").get(),
  ]);

  const titles = Object.fromEntries(qs.docs.map((d) => [d.id, d.data().title]));
  const rows = at.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.at - a.at);

  // أول محاولة لكل كويز (هي اللي بتتحسب نقاطها في المتصدرين)
  const firstOf = {};
  for (const r of [...rows].reverse()) if (!firstOf[r.quizId]) firstOf[r.quizId] = r.id;

  const pcts = rows.map((r) => (r.score / r.total) * 100);
  const stats = {
    created: qs.size,
    tries: rows.length,
    solved: new Set(rows.map((r) => r.quizId)).size,
    perfect: rows.filter((r) => r.score === r.total).length,
    avg: rows.length ? Math.round(pcts.reduce((a, b) => a + b, 0) / rows.length) : 0,
    best: rows.length ? Math.round(Math.max(...pcts)) : 0,
    streak: streakOf(rows.map((r) => r.at)),
  };

  const a = u.data()?.avatar;
  const avatar = a && AVATAR_COLORS.includes(a.color) && AVATAR_ICONS.includes(a.icon) ? a : DEFAULT_AVATAR;

  return {
    avatar,
    stats,
    badges: BADGES.map(({ on, ...b }) => ({ ...b, earned: on(stats) })),
    history: rows.slice(0, 10).map((r) => ({
      id: r.id,
      title: titles[r.quizId] || "كويز محذوف",
      score: r.score,
      total: r.total,
      pct: Math.round((r.score / r.total) * 100),
      at: r.at,
      first: firstOf[r.quizId] === r.id,
    })),
  };
}