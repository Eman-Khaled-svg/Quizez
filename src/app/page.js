import Link from "next/link";
import { db } from "@/lib/firebase";
import { getUser } from "@/lib/session";
import { logout } from "./actions";
import Login from "@/components/Login";
import Shape from "@/components/Shape";
import Icon from "@/components/Icon";
import { card, btn, btnGhost, focusRing, TILES } from "@/lib/ui";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getUser();
  if (!user) return <Login />;

  let quizzes = [];
  if (!user.admin) {
    const snap = await db().collection("quizzes").where("ownerId", "==", user.uid).get();
    quizzes = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.createdAt - a.createdAt);
  }

  return (
    <div className="grid gap-6">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white/75">أهلاً</p>
          <h1 dir="auto" className="truncate text-3xl font-extrabold">
            {user.name}
          </h1>
        </div>
        <div className="flex shrink-0 gap-2">
          {!user.admin && (
            <Link href="/profile" className={btnGhost}>
              <Icon n="fa-user" /> حسابي
            </Link>
          )}
          <form action={logout}>
            <button className={btnGhost}>
              <Icon n="fa-right-from-bracket" /> خروج
            </button>
          </form>
        </div>
      </header>

      {user.admin ? (
        <Link href="/admin" className={`${btn} w-fit`}>
          <Icon n="fa-users-gear" /> إدارة الطلاب
        </Link>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <Link href="/quiz/new" className={btn}>
              <Icon n="fa-plus" /> كويز جديد
            </Link>
            <Link href="/leaderboard" className={btnGhost}>
              <Icon n="fa-trophy" /> المتصدرين
            </Link>
          </div>

          {quizzes.length === 0 && (
            <div className={`${card} text-center leading-8`}>
              لسه معندكش كويزات. اعمل أول كويز وابدأ التحدّي.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {quizzes.map((q, i) => {
              const t = TILES[i % TILES.length];
              const flash = q.type === "flash";
              return (
                <Link
                  key={q.id}
                  href={`/quiz/${q.id}`}
                  className={`group relative block overflow-hidden rounded-xl ${t.bg} ${t.edge} ${t.fg} p-5 transition hover:-translate-y-1 ${focusRing}`}
                >
                  <Shape kind={t.shape} className="absolute -bottom-5 -left-5 h-28 w-28 opacity-20" />
                  <b dir="auto" className="relative block text-xl font-extrabold leading-8">
                    {q.title}
                  </b>
                  <div className="relative mt-4 flex items-center justify-between">
                    <span className="rounded-md bg-black/20 px-2.5 py-1 text-sm font-semibold">
                      <Icon n={flash ? "fa-clone" : "fa-circle-question"} className="me-1.5" />
                      {flash ? `${q.questions.length} كارت` : `${q.questions.length} سؤال`}
                    </span>
                    <span className="font-extrabold transition group-hover:-translate-x-1">
                      {flash ? "ذاكر" : "ابدأ"} <Icon n="fa-arrow-left" className="ms-1" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}