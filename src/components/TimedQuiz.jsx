"use client";
/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Shape from "@/components/Shape";
import { card, btn, btnGhost, focusRing, TILES } from "@/lib/ui";

// ---------- إعدادات الوقت (غيّريهم براحتك) ----------
const BASE = { mcq: 30, tf: 30 }; // الوقت الأساسي لأي سؤال بالثواني
const CHARS_PER_SEC = 12; // كل 12 حرف في السؤال والقطعة والاختيارات = ثانية قراءة زيادة
const CALC_BONUS = 60; // ثواني زيادة لو فيه قطعة فيها أرقام (يعني محتاج حساب)
const MAX_TIME = 300; // أقصى وقت للسؤال (5 دقايق)
const EXTRA = 45; // زرار "زوّد وقت": كام ثانية، ومرة واحدة في كل سؤال

// الوقت بيتحسب من طول السؤال: السؤال الطويل أو اللي فيه حسابات بياخد وقت أكتر
function timeFor(q, type) {
  const len = (q.context?.length || 0) + (q.text?.length || 0) + (q.options || []).join("").length;
  const reading = Math.ceil(len / CHARS_PER_SEC);
  const calc = q.context && /\d/.test(q.context) ? CALC_BONUS : 0;
  return Math.min(MAX_TIME, (BASE[type] ?? 30) + reading + calc);
}

const fmt = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : String(s));
const human = (s) => (s >= 60 ? `${Math.floor(s / 60)} دقيقة${s % 60 ? ` و${s % 60} ثانية` : ""}` : `${s} ثانية`);

/**
 * كويز بتايمر، سؤال واحد في الشاشة.
 * questions: [{ text, options, context? }]  (من غير الإجابات الصح)
 * onSubmit(ans) => Promise<{ score, total, review: [{ answer, explanation, picked }], recorded? }> أو { error }
 */
export default function TimedQuiz({ title, questions: qs, type = "mcq", onSubmit, note = null }) {
  const n = qs.length;
  const endRef = useRef(0); // ميعاد انتهاء السؤال الحالي (بالمللي ثانية)
  const ansRef = useRef([]); // آخر إجابات، علشان التايمر ياخد القيمة الحالية مش القديمة
  const busyRef = useRef(false); // علشان التسليم يحصل مرة واحدة بس
  const [phase, setPhase] = useState("intro"); // intro | quiz | grading | done
  const [ans, setAns] = useState(() => qs.map(() => null));
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(30);
  const [total, setTotal] = useState(30); // وقت السؤال الحالي (بيزيد لو دوست زوّد وقت)
  const [extended, setExtended] = useState(false);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    ansRef.current = ans;
  }, [ans]);

  function begin(i) {
    const t = timeFor(qs[i], type);
    setIdx(i);
    setTotal(t);
    setLeft(t);
    setExtended(false);
  }

  async function finish() {
    if (busyRef.current) return;
    busyRef.current = true;
    setErr("");
    setPhase("grading");
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const r = await onSubmit(ansRef.current);
      if (r?.error) {
        setErr(r.error);
        busyRef.current = false;
        return;
      }
      setRes(r);
      setPhase("done");
    } catch {
      setErr("حصلت مشكلة في الاتصال. إجاباتك لسه موجودة، جرّب تاني.");
      busyRef.current = false;
    }
  }

  function next() {
    if (idx + 1 >= n) finish();
    else begin(idx + 1);
  }

  function extend() {
    if (extended) return;
    endRef.current += EXTRA * 1000;
    setTotal((t) => t + EXTRA);
    setLeft((l) => l + EXTRA);
    setExtended(true);
  }

  useEffect(() => {
    if (phase !== "quiz") return;
    endRef.current = Date.now() + total * 1000;
    const id = setInterval(() => {
      const rem = Math.ceil((endRef.current - Date.now()) / 1000);
      if (rem <= 0) {
        clearInterval(id);
        next(); // الوقت خلّص: بننقل للسؤال اللي بعده بالإجابة الحالية (أو من غير إجابة)
      } else setLeft(rem);
    }, 250);
    return () => clearInterval(id);
  }, [phase, idx]);

  function restart() {
    busyRef.current = false;
    setRes(null);
    setErr("");
    setAns(qs.map(() => null));
    setIdx(0);
    setPhase("intro");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const header = (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 dir="auto" className="text-3xl font-extrabold leading-tight">
        {title}
      </h1>
      <Link href="/" className={btnGhost}>
        الرئيسية
      </Link>
    </header>
  );

  // ---------- شاشة "جاهز؟" ----------
  if (phase === "intro") {
    const times = qs.map((q) => timeFor(q, type));
    const lo = Math.min(...times);
    const hi = Math.max(...times);
    return (
      <div className="grid gap-6">
        {header}
        <div className={`${card} grid justify-items-center gap-4 py-10 text-center`}>
          <div className="text-6xl">🚀</div>
          <b className="text-2xl font-extrabold text-[#46178f]">جاهز؟</b>
          <p className="leading-8 text-[#1f1147]/80">
            {n} سؤال. وقت كل سؤال بيتحدد حسب طوله ({lo === hi ? human(lo) : `من ${human(lo)} لـ ${human(hi)}`})،
            <br />
            والأسئلة الطويلة اللي فيها حسابات بتاخد وقت أكتر. وتقدر تزوّد <b>{EXTRA} ثانية</b> مرة في كل سؤال.
            <br />
            لما الوقت يخلص بينقلك للسؤال اللي بعده لوحده، والإجابات بتظهر في الآخر بس.
          </p>
          {note}
          <button
            className={btn}
            onClick={() => {
              begin(0);
              setPhase("quiz");
            }}
          >
            ابدأ
          </button>
        </div>
      </div>
    );
  }

  // ---------- سؤال واحد بتايمر ----------
  if (phase === "quiz") {
    const q = qs[idx];
    const urgent = left <= (total >= 90 ? 10 : 5);
    return (
      <div className="grid gap-6">
        {header}

        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <span className="rounded-md bg-white px-2.5 py-0.5 text-sm font-extrabold text-[#46178f]">
              سؤال {idx + 1} من {n}
            </span>
            <span
              className={`rounded-full px-4 py-1 text-lg font-extrabold tabular-nums ${
                urgent ? "animate-pulse bg-[#e21b3c] text-white" : "bg-white text-[#46178f]"
              }`}
            >
              ⏱ {fmt(left)}
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-black/25" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={left}>
            <div
              key={`${idx}-${total}`}
              className={`h-full rounded-full transition-[width] duration-1000 ease-linear ${urgent ? "bg-[#e21b3c]" : "bg-[#ffd23f]"}`}
              style={{ width: `${Math.min(100, (left / total) * 100)}%` }}
            />
          </div>
        </div>

        <div className={`${card} grid gap-3`}>
          {q.context && (
            <p dir="auto" className="whitespace-pre-wrap rounded-lg bg-[#46178f]/10 p-4 text-base font-semibold leading-8">
              {q.context}
            </p>
          )}
          <b dir="auto" className="block text-2xl font-extrabold leading-10">
            {q.text}
          </b>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {q.options.map((o, j) => {
            const t = TILES[j % TILES.length];
            const picked = ans[idx] === j;
            return (
              <button
                key={j}
                type="button"
                aria-pressed={picked}
                onClick={() => setAns(ans.map((x, k) => (k === idx ? j : x)))}
                className={`flex min-h-[4.5rem] items-center gap-3 rounded-xl px-4 py-3 text-start text-lg font-extrabold leading-7 transition ${t.bg} ${t.fg} ${t.edge} ${
                  picked ? "translate-y-[3px] !shadow-none ring-4 ring-white" : ""
                } ${focusRing}`}
              >
                <Shape kind={t.shape} className="h-6 w-6 shrink-0" />
                <span dir="auto" className="flex-1">
                  {o}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
          <button type="button" className={`${btnGhost} disabled:opacity-40`} onClick={extend} disabled={extended}>
            ⏱ +{EXTRA} ثانية
          </button>
          <button className={`${btn} w-full`} onClick={next}>
            {idx + 1 >= n ? "إنهاء" : "التالي"}
          </button>
        </div>
      </div>
    );
  }

  // ---------- التصحيح ----------
  if (phase === "grading") {
    return (
      <div className="grid gap-6">
        {header}
        <div className={`${card} grid justify-items-center gap-4 py-12 text-center`}>
          {err ? (
            <>
              <div className="text-5xl">😕</div>
              <p dir="auto" className="font-extrabold text-[#e21b3c]">
                {err}
              </p>
              <button className={btn} onClick={finish}>
                جرّب تسلّم تاني
              </button>
            </>
          ) : (
            <>
              <div className="animate-bounce text-5xl">📝</div>
              <b className="text-xl font-extrabold text-[#46178f]">بنصحّح إجاباتك...</b>
            </>
          )}
        </div>
      </div>
    );
  }

  // ---------- النتيجة + مراجعة كل الأسئلة ----------
  const pct = res.total ? Math.round((res.score / res.total) * 100) : 0;
  const msg =
    pct >= 80 ? "ممتاز! كمّل كده." : pct >= 50 ? "حلو! مرة كمان وتبقى أحسن." : "مفيش مشكلة، المذاكرة بتيجي بالتكرار. جرّب تاني.";

  return (
    <div className="grid gap-6">
      {header}

      <div className={`${card} p-7 text-center`}>
        <div className="text-6xl font-extrabold text-[#46178f]">
          {res.score} / {res.total}
        </div>
        <div className="mt-1 text-lg font-extrabold">{pct}%</div>
        <p className="mt-2 text-[#1f1147]/70">{msg}</p>
        {res.recorded && <p className="mt-2 text-sm font-extrabold text-[#26890c]">✅ الدرجة اتسجلت</p>}
        {res.recorded && (
          <Link href="/leaderboard" className="mt-2 block text-sm font-extrabold text-[#46178f] underline">
            🏆 شوف ترتيبك
          </Link>
        )}
        <button className={`${btn} mt-5`} onClick={restart}>
          حلّه تاني
        </button>
        <Link href="/" className="mt-4 block text-sm font-extrabold text-[#46178f] underline">
          ارجع للرئيسية
        </Link>
      </div>

      {qs.map((q, i) => {
        const r = res.review[i];
        return (
          <section key={i} className="grid gap-3">
            <div className={card}>
              <span className="mb-2 inline-block rounded-md bg-[#46178f] px-2.5 py-0.5 text-sm font-extrabold text-white">
                سؤال {i + 1} من {n}
              </span>
              {r.picked === null && (
                <span className="mb-2 ms-2 inline-block rounded-md bg-[#e21b3c]/10 px-2.5 py-0.5 text-sm font-extrabold text-[#e21b3c]">
                  ⏱ ما جاوبتش
                </span>
              )}
              {q.context && (
                <p dir="auto" className="mb-3 whitespace-pre-wrap rounded-lg bg-[#46178f]/10 p-4 text-base font-semibold leading-8">
                  {q.context}
                </p>
              )}
              <b dir="auto" className="block text-xl font-extrabold leading-9">
                {q.text}
              </b>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {q.options.map((o, j) => {
                const t = TILES[j % TILES.length];
                const picked = r.picked === j;
                const correct = j === r.answer;
                const wrong = picked && !correct;
                return (
                  <div
                    key={j}
                    className={`flex min-h-[4.5rem] items-center gap-3 rounded-xl px-4 py-3 text-lg font-extrabold leading-7 ${t.bg} ${t.fg} ${t.edge} ${
                      correct ? "ring-4 ring-white" : wrong ? "" : "opacity-40"
                    }`}
                  >
                    <Shape kind={t.shape} className="h-6 w-6 shrink-0" />
                    <span dir="auto" className="flex-1">
                      {o}
                    </span>
                    {correct && (
                      <span aria-label="الإجابة الصح" className="grid h-8 w-8 place-items-center rounded-full bg-white text-lg text-[#26890c]">
                        ✓
                      </span>
                    )}
                    {wrong && (
                      <span aria-label="إجابتك غلط" className="grid h-8 w-8 place-items-center rounded-full bg-white text-lg text-[#e21b3c]">
                        ✗
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {r.explanation && (
              <p className="rounded-xl bg-white p-4 text-sm leading-7 text-[#1f1147] shadow-[0_4px_0_rgba(0,0,0,0.25)]">
                <b>الشرح: </b>
                <span dir="auto">{r.explanation}</span>
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}