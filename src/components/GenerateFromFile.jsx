"use client";
import { useState } from "react";
import { card, input, btn, focusRing } from "@/lib/ui";

export default function GenerateFromFile({ onGenerated }) {
  const [file, setFile] = useState(null);
  const [count, setCount] = useState(10);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: "", ok: false });

  async function go() {
    if (!file) return setMsg({ text: "اختار ملف الأول", ok: false });
    setBusy(true);
    setMsg({ text: "", ok: false });
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("count", String(count));
      const r = await fetch("/api/generate", { method: "POST", body: fd });
      const d = await r.json();
      if (!r.ok) setMsg({ text: d.error || "حصلت مشكلة", ok: false });
      else {
        onGenerated(d);
        setMsg({ text: `تم! اتولّد ${d.questions.length} سؤال. راجعهم وعدّل عليهم قبل الحفظ.`, ok: true });
      }
    } catch (e) {
      setMsg({ text: "حصلت مشكلة في الاتصال، جرّب تاني.", ok: false });
    }
    setBusy(false);
  }

  return (
    <div className={`${card} grid gap-3`}>
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-[#46178f] px-3 py-1 text-sm font-extrabold text-white">AI</span>
        <b className="text-lg">ولّد الأسئلة من ملف</b>
      </div>

      <input
        type="file"
        accept=".pdf,.docx,.pptx,.txt,.md"
        aria-label="ملف المادة"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        className={`block w-full rounded-lg border-2 border-dashed border-[#46178f]/40 bg-white p-3 text-sm file:me-3 file:rounded-md file:border-0 file:bg-[#46178f] file:px-3 file:py-2 file:text-sm file:font-extrabold file:text-white ${focusRing}`}
      />

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-extrabold">
          عدد الأسئلة
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className={`${input} !w-auto`}>
            {[5, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className={btn} disabled={busy} onClick={go}>
          {busy ? "بيفكر… ممكن ياخد دقيقة" : "ولّد الأسئلة"}
        </button>
      </div>

      <p role="status" className={`text-sm font-extrabold ${msg.ok ? "text-[#26890c]" : "text-[#e21b3c]"} ${msg.text ? "" : "hidden"}`}>
        {msg.text}
      </p>
      <p className="text-sm text-[#1f1147]/60">PDF أو DOCX أو PPTX أو TXT، لحد 4 ميجا. الـ AI ممكن يغلط، فراجع الأسئلة قبل ما تحفظ.</p>
    </div>
  );
}