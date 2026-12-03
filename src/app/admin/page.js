import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/firebase";
import { getUser } from "@/lib/session";
import NewStudent from "@/components/NewStudent";
import StudentRow from "@/components/StudentRow";
import { card, btnGhost } from "@/lib/ui";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const user = await getUser();
  if (!user?.admin) redirect("/");
  const snap = await db().collection("users").get();
  const students = snap.docs
    .map((d) => ({ id: d.id, name: d.data().name, code: d.data().code || null, createdAt: d.data().createdAt || 0 }))
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="grid gap-5">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">إدارة الطلاب ({students.length})</h1>
        <Link href="/" className={btnGhost}>
          رجوع
        </Link>
      </header>

      <NewStudent />

      <div className={card}>
        {students.length === 0 && <p className="py-4 text-center text-[#1f1147]/60">لسه مفيش طلاب.</p>}
        <ul className="divide-y divide-[#1f1147]/10">
          {students.map((s) => (
            <StudentRow key={s.id} id={s.id} name={s.name} code={s.code} />
          ))}
        </ul>
      </div>
    </div>
  );
}