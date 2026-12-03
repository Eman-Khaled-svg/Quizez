"use client";

import { useState } from "react";
import Link from "next/link";
import QuizForm from "./QuizForm";
import AiPanel from "./AiPanel";
import { card, btnGhost } from "@/lib/ui";

export default function NewQuizChooser() {
  const [mode, setMode] = useState(null); // null | "ai" | "manual"

  if (mode) {
    return (
      <div className="grid gap-5">
        <div>
          <button type="button" className={btnGhost} onClick={() => setMode(null)}>
            → رجوع
          </button>
        </div>
        {mode === "ai" ? <AiPanel /> : <QuizForm />}
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold leading-tight">كويز جديد</h1>
        <Link href="/" className={btnGhost}>
          الرئيسية
        </Link>
      </header>

      <div className="grid gap-5 sm:grid-cols-2">
        {/* كارت الذكاء الاصطناعي */}
        <button
          type="button"
          onClick={() => setMode("ai")}
          className="group relative grid content-start gap-3 overflow-hidden rounded-3xl bg-gradient-to-br from-[#e21b3c] via-[#c026d3] to-[#1368ce] p-7 text-start text-white shadow-[0_8px_0_rgba(0,0,0,0.3)] transition hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-1/2 animate-[spin_14s_linear_infinite] bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.35),transparent_40%)]"
          />
          <span className="relative text-5xl transition group-hover:rotate-6 group-hover:scale-110">✨</span>
          <b className="relative text-2xl font-extrabold">بالذكاء الاصطناعي</b>
          <span className="relative text-white/90">ارفع ملفك وهو يطلّعلك مذاكرة جاهزة في ثواني</span>
          <span className="relative flex flex-wrap gap-2 pt-1">
            {["🔘 اختيار من متعدد", "✅ صح وغلط", "🃏 فلاش كاردز"].map((t) => (
              <i key={t} className="rounded-full bg-white/25 px-3 py-1 text-xs font-bold not-italic backdrop-blur">
                {t}
              </i>
            ))}
          </span>
        </button>

        {/* كارت الأسئلة اليدوي */}
        <button
          type="button"
          onClick={() => setMode("manual")}
          className={`${card} group grid content-start gap-3 text-start transition hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd23f]`}
        >
          <span className="text-5xl transition group-hover:-rotate-6 group-hover:scale-110">✍️</span>
          <b className="text-2xl font-extrabold text-[#46178f]">بإيدك</b>
          <span className="text-[#1f1147]/70">اكتب الأسئلة والاختيارات بنفسك وتحكّم في كل حاجة</span>
        </button>
      </div>
    </div>
  );
}