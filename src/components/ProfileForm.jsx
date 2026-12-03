"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateName } from "@/app/actions";
import Icon from "@/components/Icon";
import { input, btn } from "@/lib/ui";

export default function ProfileForm({ name }) {
  const router = useRouter();
  const [v, setV] = useState(name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: "", ok: false });

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg({ text: "", ok: false });
    const r = await updateName(v);
    setBusy(false);
    if (r?.error) return setMsg({ text: r.error, ok: false });
    setV(r.name);
    setMsg({ text: "اتحفظ الاسم الجديد", ok: true });
    router.refresh();
  }

  return (
    <form onSubmit={save} className="grid gap-3">
      <label className="grid gap-1.5 text-sm font-extrabold">
        اسمك
        <input className={input} value={v} maxLength={40} dir="auto" onChange={(e) => setV(e.target.value)} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button className={btn} disabled={busy || v.trim().length < 2 || v.trim() === name}>
          <Icon n="fa-floppy-disk" /> {busy ? "جاري الحفظ..." : "حفظ"}
        </button>
        <p role="status" className={`text-sm font-extrabold ${msg.ok ? "text-[#26890c]" : "text-[#e21b3c]"} ${msg.text ? "" : "hidden"}`}>
          {msg.text}
        </p>
      </div>
    </form>
  );
}