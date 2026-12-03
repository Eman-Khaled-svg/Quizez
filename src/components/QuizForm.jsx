"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createQuiz } from "@/app/actions";
import Shape from "@/components/Shape";
import { card, input, btn, btnGhost, focusRing, TILES } from "@/lib/ui";

const blank = () => ({ text: "", context: "", options: ["", "", "", ""], answer: 0, explanation: "" });

export default function QuizForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [qs, setQs] = useState([blank()]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (i, patch) => setQs(qs.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const setOpt = (i, j, v) => set(i, { options: qs[i].options.map((o, k) => (k === j ? v : o)) });

  async function save() {
    setErr("");
    setBusy(true);
    // القطعة بتتبعت بس لو مكتوبة
    const questions = qs.map(({ context, ...rest }) => (context.trim() ? { ...rest, context: context.trim() } : rest));
    const r = await createQuiz({ title, questions });
    setBusy(false);
    if (r?.error) return setErr(r.error);
    router.push("/quiz/" + r.id);
  }

  return (
    <div className="grid gap-5">
      <h1 className="text-3xl font-extrabold">كويز جديد</h1>

      <div className={card}>
        <input
          className={`${input} h-14 text-lg`}
          placeholder="عنوان الكويز"
          aria-label="عنوان الكويز"
          dir="auto"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      {qs.map((q, i) => (
        <div key={i} className={`${card} grid gap-3`}>
          <div className="flex items-center justify-between">
            <span className="rounded-md bg-[#46178f] px-3 py-1 text-sm font-extrabold text-white">سؤال {i + 1}</span>
            {qs.length > 1 && (
              <button
                type="button"
                className={`rounded-lg px-3 py-1 text-sm font-extrabold text-[#e21b3c] transition hover:bg-[#e21b3c]/10 ${focusRing}`}
                onClick={() => setQs(qs.filter((_, k) => k !== i))}
              >
                حذف
              </button>
            )}
          </div>

          <details className="rounded-lg border-2 border-[#46178f]/15 p-3" open={!!q.context}>
            <summary className="cursor-pointer text-sm font-extrabold text-[#46178f]">قطعة أو بيانات للسؤال (اختياري)</summary>
            <textarea
              className={`${input} mt-2 min-h-24`}
              placeholder="اكتب القطعة أو الحالة أو الأرقام اللي السؤال معتمد عليها"
              dir="auto"
              value={q.context}
              onChange={(e) => set(i, { context: e.target.value })}
            />
          </details>

          <input
            className={`${input} text-lg`}
            placeholder="نص السؤال"
            dir="auto"
            value={q.text}
            onChange={(e) => set(i, { text: e.target.value })}
          />

          <div className="grid gap-2">
            {q.options.map((o, j) => {
              const t = TILES[j % TILES.length];
              const right = q.answer === j;
              return (
                <div key={j} className="flex items-center gap-2">
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg ${t.bg} ${t.fg}`}>
                    <Shape kind={t.shape} className="h-5 w-5" />
                  </span>
                  <input
                    className={`${input} ${right ? "!border-[#26890c] !bg-[#26890c]/10" : ""}`}
                    placeholder={`الاختيار ${j + 1}`}
                    dir="auto"
                    value={o}
                    onChange={(e) => setOpt(i, j, e.target.value)}
                  />
                  <input
                    type="radio"
                    name={`a${i}`}
                    checked={right}
                    onChange={() => set(i, { answer: j })}
                    className="h-6 w-6 shrink-0 accent-[#26890c]"
                    aria-label={`الاختيار ${j + 1} هو الإجابة الصح`}
                  />
                </div>
              );
            })}
          </div>
          <p className="text-sm text-[#1f1147]/60">علّم الدايرة جنب الإجابة الصح.</p>

          <input
            className={input}
            placeholder="شرح الإجابة (اختياري)"
            dir="auto"
            value={q.explanation}
            onChange={(e) => set(i, { explanation: e.target.value })}
          />
        </div>
      ))}

      <p role="alert" className={`rounded-lg bg-white px-4 py-2 text-sm font-extrabold text-[#e21b3c] ${err ? "" : "hidden"}`}>
        {err}
      </p>

      <div className="flex flex-wrap gap-3">
        <button type="button" className={btnGhost} onClick={() => setQs([...qs, blank()])}>
          + سؤال
        </button>
        <button type="button" className={btn} disabled={busy} onClick={save}>
          {busy ? "جاري الحفظ..." : "حفظ الكويز"}
        </button>
      </div>
    </div>
  );
}