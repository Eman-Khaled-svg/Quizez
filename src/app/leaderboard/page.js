import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { getLeaderboard } from "@/lib/leaderboard";
import Icon from "@/components/Icon";
import { card, btnGhost } from "@/lib/ui";

export const dynamic = "force-dynamic";

// المنصة: التاني في النص الشمال، الأول في النص، التالت يمين (الترتيب ده بيبان متماثل في العربي والإنجليزي)
const PODIUM = [
  { place: 2, color: "text-[#8b95a5]", h: "h-28", bg: "bg-[#cfd4dc]" },
  { place: 1, color: "text-[#d89e00]", h: "h-40", bg: "bg-[#ffd23f]" },
  { place: 3, color: "text-[#b86b2b]", h: "h-20", bg: "bg-[#e0a060]" },
];

// الشارات: أيقونة + لون + اسم (بيظهر عند الوقوف عليها وللقارئ الصوتي)
const BADGES = [
  { icon: "fa-crown", color: "text-[#d89e00]", label: "الأول", on: (r, rank) => rank === 1 },
  { icon: "fa-star", color: "text-[#1368ce]", label: "درجة كاملة", on: (r) => r.perfect > 0 },
  { icon: "fa-fire", color: "text-[#e21b3c]", label: "3 أيام ورا بعض", on: (r) => r.streak >= 3 },
  { icon: "fa-book", color: "text-[#46178f]", label: "10 كويزات", on: (r) => r.quizzes >= 10 },
];

function Badges({ r, rank }) {
  return BADGES.filter((b) => b.on(r, rank)).map((b) => (
    <span key={b.icon} title={b.label} className="ms-1.5 inline-block">
      <Icon n={b.icon} className={b.color} />
      <span className="sr-only">{b.label}</span>
    </span>
  ));
}

export default async function LeaderboardPage({ searchParams }) {
  const user = await getUser();
  if (!user) redirect("/");
  const sp = await searchParams;
  const range = sp?.range === "all" ? "all" : "week";

  const rows = await getLeaderboard(range);
  const myIdx = rows.findIndex((r) => r.uid === user.uid);
  const me = myIdx >= 0 ? rows[myIdx] : null;
  const ahead = myIdx > 0 ? rows[myIdx - 1] : null;

  const tab = (value, label) => (
    <Link
      href={`/leaderboard?range=${value}`}
      className={`rounded-full px-5 py-2 text-sm font-extrabold transition ${
        range === value ? "bg-white text-[#46178f] shadow-[0_4px_0_rgba(0,0,0,0.25)]" : "bg-white/15 text-white hover:bg-white/25"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold leading-tight">
          <Icon n="fa-trophy" className="me-2 text-[#ffd23f]" />
          المتصدرين
        </h1>
        <Link href="/" className={btnGhost}>
          <Icon n="fa-house" /> الرئيسية
        </Link>
      </header>

      <div className="flex gap-2">
        {tab("week", "هذا الأسبوع")}
        {tab("all", "كل الوقت")}
      </div>

      {/* ترتيبك */}
      <div className={`${card} grid gap-1 text-center`}>
        {me ? (
          <>
            <div className="text-4xl font-extrabold text-[#46178f]">
              #{myIdx + 1} <span className="text-base font-bold text-[#1f1147]/60">من {rows.length}</span>
            </div>
            <p className="font-extrabold">
              {me.points} نقطة
              {me.streak > 0 && (
                <span>
                  {" "}
                  · <Icon n="fa-fire" className="text-[#e21b3c]" /> {me.streak} يوم ورا بعض
                </span>
              )}
            </p>
            <p className="text-sm text-[#1f1147]/70">
              {ahead ? (
                <>
                  اكسب {ahead.points - me.points + 1} نقطة زيادة وتعدّي{" "}
                  <b dir="auto" className="font-extrabold">
                    {ahead.name}
                  </b>{" "}
                  <Icon n="fa-dumbbell" className="text-[#46178f]" />
                </>
              ) : (
                <>
                  أنت في المقدمة <Icon n="fa-crown" className="text-[#d89e00]" /> حافظ على مكانك
                </>
              )}
            </p>
          </>
        ) : (
          <p className="leading-8">
            لسه معندكش محاولات في الفترة دي. حلّ كويز وادخل المنافسة <Icon n="fa-rocket" className="text-[#46178f]" />
          </p>
        )}
      </div>

      {rows.length === 0 && (
        <div className={`${card} text-center leading-8`}>
          لسه محدش حلّ كويز في الفترة دي. كون أول واحد! <Icon n="fa-medal" className="text-[#d89e00]" />
        </div>
      )}

      {/* المنصة */}
      {rows.length > 0 && (
        <div className="flex items-end justify-center gap-3 pt-4">
          {PODIUM.map((p) => {
            const r = rows[p.place - 1];
            if (!r) return <div key={p.place} className="w-28 sm:w-36" />;
            return (
              <div key={p.place} className="flex w-28 flex-col items-center gap-1 sm:w-36">
                <span className={`text-4xl ${p.color} ${p.place === 1 ? "animate-bounce" : ""}`}>
                  <Icon n="fa-medal" />
                  <span className="sr-only">المركز {p.place}</span>
                </span>
                <b dir="auto" className="w-full truncate text-center text-sm font-extrabold">
                  {r.name}
                </b>
                <span className="text-xs font-bold text-white/80">{r.points} نقطة</span>
                <div
                  className={`${p.h} ${p.bg} grid w-full justify-items-center rounded-t-xl pt-2 text-3xl font-extrabold text-[#46178f] shadow-[0_6px_0_rgba(0,0,0,0.25)] ${
                    r.uid === user.uid ? "ring-4 ring-white" : ""
                  }`}
                >
                  {p.place}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* باقي الترتيب */}
      {rows.length > 3 && (
        <div className="grid gap-3">
          {rows.slice(3).map((r, i) => {
            const rank = i + 4;
            return (
              <div
                key={r.uid}
                className={`${card} flex items-center gap-3 !p-4 ${r.uid === user.uid ? "ring-4 ring-[#ffd23f]" : ""}`}
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#46178f] font-extrabold text-white">
                  {rank}
                </span>
                <div className="min-w-0 flex-1">
                  <b dir="auto" className="block truncate font-extrabold">
                    {r.name}
                    <Badges r={r} rank={rank} />
                  </b>
                  <span className="text-xs font-semibold text-[#1f1147]/60">
                    {r.quizzes} كويز · دقة {r.accuracy}%
                  </span>
                </div>
                <span className="font-extrabold text-[#46178f]">{r.points}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid gap-2 text-center text-xs leading-6 text-white/70">
        <p>
          النقاط = 10 لكل إجابة صح في <b>أول محاولة</b> لكل كويز. إعادة الكويز للمذاكرة بس ومبتزودش النقاط.
        </p>
        <p className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {BADGES.map((b) => (
            <span key={b.icon}>
              <Icon n={b.icon} className="me-1.5 text-[#ffd23f]" />
              {b.label}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}