"use client";
/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createQuiz } from "@/app/actions";
import FlashcardViewer from "@/components/FlashcardViewer";
import TimedQuiz from "@/components/TimedQuiz";
import { pending } from "@/lib/pending";
import { card, btn, btnGhost } from "@/lib/ui";

const KEY = "qz_ai_practice";
const META = {
  mcq: { icon: "🔘", label: "الاختيار من متعدد" },
  tf: { icon: "✅", label: "الصح والغلط" },
  flash: { icon: "🃏", label: "الفلاش كاردز" },
};

export default function Practice() {
  const router = useRouter();
  const started = useRef(false);
  const [status, setStatus] = useState("loading"); // loading | error | ready
  const [type, setType] = useState("mcq");
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");

  function load(data) {
    setType(data.type || "mcq");
    setResult(data);
    setStatus("ready");
  }

  // ---------- التوليد + الحفظ، وبعدين فتح الكويز المحفوظ ----------
  useEffect(() => {
    if (started.current) return; // في وضع التطوير React بيشغّل الـ effect مرتين
    started.current = true;

    const job = pending.job;
    pending.job = null;

    // ريفريش للصفحة: الملف ضاع، بس لو آخر نتيجة ما اتحفظتش بنرجّعها من التاب
    if (!job) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(KEY));
        if (saved?.questions?.length) return load(saved);
      } catch {}
      router.replace("/quiz/new");
      return;
    }

    setType(job.type);
    (async () => {
      try {
        const fd = new FormData();
        fd.append("file", job.file);
        fd.append("count", String(job.count));
        fd.append("type", job.type);
        const r = await fetch("/api/generate", { method: "POST", body: fd });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error || "حصلت مشكلة، جرّب تاني");

        let saveErr = "";
        try {
          const s = await createQuiz({
            title: data.title || META[data.type]?.label || "كويز بالذكاء الاصطناعي",
            type: data.type,
            questions: data.questions,
          });
          if (s?.id) {
            // اتحفظ: بنفتح الكويز المحفوظ (بالتايمر وسؤال في الشاشة)، ومش محتاجين نسيب نسخة في التاب
            try {
              sessionStorage.removeItem(KEY);
            } catch {}
            router.replace(`/quiz/${s.id}?new=1`);
            return;
          }
          saveErr = s?.error || "ما اتحفظش";
        } catch {
          saveErr = "مشكلة في الاتصال";
        }

        // الحفظ فشل: بنكمّل المذاكرة هنا، والنتيجة متحفظة في التاب لو عملتي ريفريش
        const full = { ...data, saveErr };
        try {
          sessionStorage.setItem(KEY, JSON.stringify(full));
        } catch {}
        load(full);
      } catch (e) {
        setErr(e.message || "حصلت مشكلة في الاتصال");
        setStatus("error");
      }
    })();
  }, []);

  const header = (title) => (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-extrabold leading-tight">{title}</h1>
      <div className="flex gap-2">
        <Link href="/" className={btnGhost}>
          الرئيسية
        </Link>
        <Link href="/quiz/new" className={btnGhost}>
          رجوع
        </Link>
      </div>
    </header>
  );

  // ---------- شاشة التحميل ----------
  if (status === "loading") {
    const m = META[type] || META.mcq;
    return (
      <div className="grid gap-6">
        {header("بنجهّز مذاكرتك")}
        <div className={`${card} grid justify-items-center gap-4 py-14 text-center`}>
          <div className="animate-bounce text-6xl">{m.icon}</div>
          <b className="text-xl font-extrabold text-[#46178f]">الذكاء الاصطناعي بيجهّز {m.label}...</b>
          <div className="h-2 w-56 animate-pulse rounded-full bg-[#46178f]/30" />
          <p className="text-sm text-[#1f1147]/70">ممكن ياخد لحد دقيقة، متقفلش الصفحة</p>
        </div>
      </div>
    );
  }

  // ---------- الخطأ ----------
  if (status === "error") {
    return (
      <div className="grid gap-6">
        {header("حصلت مشكلة")}
        <div className={`${card} grid justify-items-center gap-4 py-10 text-center`}>
          <div className="text-5xl">😕</div>
          <p dir="auto" className="font-extrabold text-[#e21b3c]">
            {err}
          </p>
          <Link href="/quiz/new" className={btn}>
            ارجع وجرّب تاني
          </Link>
        </div>
      </div>
    );
  }

  // ---------- الحفظ فشل: مذاكرة محلية بس ----------
  const note = (
    <div className="grid justify-items-center gap-1">
      <small dir="auto" className="text-xs font-extrabold text-[#e21b3c]">
        ⚠️ ما اتحفظش: {result.saveErr}
      </small>
      {result.provider && (
        <small className="text-xs font-semibold text-[#1f1147]/50">
          اتولّدت بواسطة: {result.provider}
          {result.verified ? " ✅ والإجابات اتراجعت" : ""}
        </small>
      )}
    </div>
  );

  if (result.type === "flash") {
    return (
      <div className="grid gap-6">
        {header(result.title || "فلاش كاردز")}
        {note}
        <FlashcardViewer cards={result.questions} />
      </div>
    );
  }

  return (
    <TimedQuiz
      title={result.title || META[result.type]?.label || "مذاكرة"}
      type={result.type}
      questions={result.questions}
      note={note}
      // من غير حفظ مفيش تسجيل: بنصحّح هنا لأن الإجابات معانا
      onSubmit={async (ans) => {
        const review = result.questions.map((q, i) => ({
          answer: q.answer,
          explanation: q.explanation || "",
          picked: Number.isInteger(ans[i]) ? ans[i] : null,
        }));
        return { score: review.filter((r) => r.picked === r.answer).length, total: review.length, review };
      }}
    />
  );
}