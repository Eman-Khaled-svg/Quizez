import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/firebase";
import { getUser } from "@/lib/session";
import Solve from "@/components/Solve";

export const dynamic = "force-dynamic";

export default async function QuizPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getUser();
  if (!user || user.admin) redirect("/");
  const doc = await db().collection("quizzes").doc(id).get();
  if (!doc.exists || doc.data().ownerId !== user.uid) notFound();
  const { title, questions, type } = doc.data();

  // الفلاش كاردز مفيهاش إجابات صح وغلط، فبنبعتها كلها (وش وضهر)
  // الكويز العادي: الإجابات الصح ما بتتبعتش للمتصفح، والقطعة (context) بتتبعت لو موجودة
  const safe =
    type === "flash"
      ? questions.map(({ front, back }) => ({ front, back }))
      : questions.map(({ text, options, context }) => (context ? { text, options, context } : { text, options }));

  return <Solve quiz={{ id: doc.id, title, type: type || "mcq", questions: safe }} isNew={sp?.new === "1"} />;
}