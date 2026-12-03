"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Shape from "@/components/Shape";
import { pending } from "@/lib/pending";
import { card, btn, focusRing, TILES } from "@/lib/ui";

const MAX_FILE = 4 * 1024 * 1024;

const TYPES = [
  { id: "mcq", name: "اختيار من متعدد", hint: "4 اختيارات وإجابة واحدة" },
  { id: "tf", name: "صح وغلط", hint: "عبارات تحكم عليها" },
  { id: "flash", name: "فلاش كاردز", hint: "كروت وش وضهر للحفظ" },
];

export default function AiPanel() {
  const router = useRouter();
  const [type, setType] = useState("mcq");
  const [count, setCount] = useState(10);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  // بنفتح صفحة الحل على طول، والتوليد بيحصل هناك وهي بتعرض شاشة تحميل
  function start() {
    if (!file) return setError("اختار ملف الأول");
    if (file.size > MAX_FILE) return setError("الملف أكبر من 4 ميجا");
    pending.job = { file, count, type };
    router.push("/quiz/practice");
  }

  return (
    <div className={`${card} grid gap-5`}>
      <h2 className="text-2xl font-extrabold text-[#46178f]">✨ المذاكرة بالذكاء الاصطناعي</h2>

      <div className="grid gap-3 sm:grid-cols-3">
        {TYPES.map((t, i) => {
          const tile = TILES[i % TILES.length];
          const on = type === t.id;
          return (
            <button
              type="button"
              key={t.id}
              aria-pressed={on}
              onClick={() => setType(t.id)}
              className={`grid content-start justify-items-start gap-1 rounded-xl px-4 py-4 text-start transition ${tile.bg} ${tile.fg} ${tile.edge} ${
                on ? "translate-y-[3px] !shadow-none ring-4 ring-[#46178f]" : "opacity-80 hover:opacity-100"
              } ${focusRing}`}
            >
              <Shape kind={tile.shape} className="h-6 w-6" />
              <b className="text-lg font-extrabold">{t.name}</b>
              <small className="font-semibold opacity-90">{t.hint}</small>
            </button>
          );
        })}
      </div>

      <label className="grid gap-1.5 text-sm font-bold">
        الملف
        <input
          type="file"
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setError("");
          }}
          className="block w-full rounded-lg border-2 border-[#46178f]/20 p-2 text-sm file:me-3 file:rounded-md file:border-0 file:bg-[#46178f] file:px-3 file:py-1.5 file:font-bold file:text-white"
        />
      </label>

      <label className="grid gap-1.5 text-sm font-bold">
        العدد: {count}
        <input
          type="range"
          min={3}
          max={20}
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
          className="w-full accent-[#46178f]"
        />
      </label>

      <p role="alert" className={`rounded-lg bg-[#e21b3c]/10 px-4 py-2 text-sm font-extrabold text-[#e21b3c] ${error ? "" : "hidden"}`}>
        {error}
      </p>

      <button type="button" className={`${btn} w-full`} onClick={start}>
        ولّد ✨
      </button>
    </div>
  );
}