"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createStudent } from "@/app/actions";
import { card, input, btn } from "@/lib/ui";

export default function NewStudent() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [made, setMade] = useState(null);
  const [err, setErr] = useState("");

  async function add(e) {
    e.preventDefault();
    setErr("");
    const r = await createStudent(name);
    if (r?.error) return setErr(r.error);
    setMade(r);
    setName("");
    router.refresh();
  }

  return (
    <div className={card}>
      <h2 className="mb-3 text-lg font-extrabold">إضافة طالب</h2>
      <form onSubmit={add} className="flex gap-3">
        <input className={input} placeholder="اسم الطالب" aria-label="اسم الطالب" value={name} onChange={(e) => setName(e.target.value)} />
        <button className={`${btn} shrink-0`}>إضافة</button>
      </form>
      {err && (
        <p role="alert" className="mt-3 text-sm font-extrabold text-[#e21b3c]">
          {err}
        </p>
      )}
      {made && (
        <div className="mt-4 rounded-lg border-2 border-[#26890c] bg-[#26890c]/10 p-4">
          <p className="text-sm">
            كود <b>{made.name}</b>
          </p>
          <p dir="ltr" className="mt-1 w-fit font-mono text-2xl font-extrabold tracking-widest text-[#46178f]">
            {made.code}
          </p>
          <p className="mt-2 text-sm text-[#1f1147]/60">الكود محفوظ في القايمة تحت ومش هيضيع.</p>
        </div>
      )}
    </div>
  );
}