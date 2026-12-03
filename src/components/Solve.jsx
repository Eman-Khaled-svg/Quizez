"use client";
import Link from "next/link";
import { submitAttempt } from "@/app/actions";
import FlashcardViewer from "@/components/FlashcardViewer";
import TimedQuiz from "@/components/TimedQuiz";
import { btnGhost } from "@/lib/ui";

export default function Solve({ quiz, isNew = false }) {
  const note = isNew ? (
    <small className="text-xs font-extrabold text-[#26890c]">💾 اتحفظ في كويزاتي، هتلاقيه في الرئيسية</small>
  ) : null;

  // الفلاش كاردز: كروت بتتقلب من غير أسئلة ولا درجات
  if (quiz.type === "flash") {
    return (
      <div className="grid gap-6">
        <header className="flex items-center justify-between gap-3">
          <h1 dir="auto" className="text-3xl font-extrabold leading-tight">
            {quiz.title}
          </h1>
          <Link href="/" className={btnGhost}>
            الرئيسية
          </Link>
        </header>
        {note}
        <FlashcardViewer cards={quiz.questions} />
      </div>
    );
  }

  return (
    <TimedQuiz
      title={quiz.title}
      type={quiz.type}
      questions={quiz.questions}
      note={note}
      // التصحيح على السيرفر، وبيسجّل المحاولة في attempts
      onSubmit={async (ans) => {
        const r = await submitAttempt(quiz.id, ans);
        return r?.error ? r : { ...r, recorded: true };
      }}
    />
  );
}