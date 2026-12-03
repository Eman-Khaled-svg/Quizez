"use client";
import { useState } from "react";
import { deleteMyData } from "@/app/actions";
import Icon from "./Icon";
import { btnGhost, input } from "@/lib/ui";

const WORD = "حذف";

export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [t, setT] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go() {
    setBusy(true);
    setErr("");
    const r = await deleteMyData(t); // لو نجح بيحوّلك للرئيسية لوحده
    if (r?.error) {
      setBusy(false);
      setErr(r.error);
    }
  }

  if (!open)
    return (
      <button type="button" className={btnGhost.replace("text-white", "text-[#e21b3c]")} onClick={() => setOpen(true)}>
        <Icon n="fa-trash-can" /> حذف بياناتي
      </button>
    );

  return (
    <div className="grid gap-3 rounded-xl border-2 border-[#e21b3c] bg-[#e21b3c]/5 p-4">
      <p className="text-sm font-extrabold leading-7 text-[#e21b3c]">
        <Icon n="fa-triangle-exclamation" className="me-1.5" />
        هيتمسح حسابك وكل كويزاتك ومحاولاتك ونقاطك نهائيًا، ومش هتقدر ترجّعهم.
      </p>
      <label className="grid gap-1.5 text-sm font-extrabold">
        اكتب كلمة «{WORD}» علشان تأكّد
        <input className={input} value={t} dir="auto" onChange={(e) => setT(e.target.value)} />
      </label>
      <p role="alert" className={`text-sm font-extrabold text-[#e21b3c] ${err ? "" : "hidden"}`}>
        {err}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy || t.trim() !== WORD}
          onClick={go}
          className="inline-flex items-center gap-2 rounded-xl bg-[#e21b3c] px-5 py-3 text-sm font-extrabold text-white shadow-[0_5px_0_#9b1229] transition active:translate-y-[4px] active:shadow-none disabled:opacity-40 disabled:shadow-none"
        >
          <Icon n="fa-trash-can" /> {busy ? "جاري الحذف..." : "احذف كل حاجة"}
        </button>
        <button type="button" className={btnGhost.replace("text-white", "text-[#1f1147]")} onClick={() => { setOpen(false); setT(""); setErr(""); }}>
          إلغاء
        </button>
      </div>
    </div>
  );
}