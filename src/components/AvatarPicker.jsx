"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateAvatar } from "@/app/actions";
import Avatar from "./Avatar";
import Icon from "./Icon";
import { AVATAR_COLORS, AVATAR_ICONS } from "@/lib/avatar";
import { btn, focusRing } from "@/lib/ui";

export default function AvatarPicker({ initial }) {
  const router = useRouter();
  const [av, setAv] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ text: "", ok: false });
  const dirty = av.color !== initial.color || av.icon !== initial.icon;

  async function save() {
    setBusy(true);
    setMsg({ text: "", ok: false });
    const r = await updateAvatar(av);
    setBusy(false);
    if (r?.error) return setMsg({ text: r.error, ok: false });
    setMsg({ text: "اتحفظ الأفاتار", ok: true });
    router.refresh();
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-4">
        <Avatar avatar={av} className="h-20 w-20 text-4xl" />
        <p className="text-sm text-[#1f1147]/70">اختار لون وأيقونة، وهتظهر في حسابك.</p>
      </div>

      <div role="group" aria-label="اللون" className="flex flex-wrap gap-2">
        {AVATAR_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={av.color === c}
            aria-label={`لون ${c}`}
            onClick={() => setAv({ ...av, color: c })}
            className={`grid h-10 w-10 place-items-center rounded-full text-white transition ${av.color === c ? "scale-110 ring-4 ring-[#1f1147]/30" : ""} ${focusRing}`}
            style={{ background: c }}
          >
            {av.color === c && <Icon n="fa-check" />}
          </button>
        ))}
      </div>

      <div role="group" aria-label="الأيقونة" className="grid grid-cols-6 gap-2">
        {AVATAR_ICONS.map((ic) => (
          <button
            key={ic}
            type="button"
            aria-pressed={av.icon === ic}
            aria-label={ic.replace("fa-", "")}
            onClick={() => setAv({ ...av, icon: ic })}
            className={`grid h-12 place-items-center rounded-lg border-2 text-xl transition ${av.icon === ic ? "border-[#46178f] bg-[#46178f]/10 text-[#46178f]" : "border-[#1f1147]/10 text-[#1f1147]/60 hover:border-[#46178f]/40"} ${focusRing}`}
          >
            <Icon n={ic} />
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={btn} disabled={busy || !dirty} onClick={save}>
          <Icon n="fa-floppy-disk" /> {busy ? "جاري الحفظ..." : "حفظ الأفاتار"}
        </button>
        <p role="status" className={`text-sm font-extrabold ${msg.ok ? "text-[#26890c]" : "text-[#e21b3c]"} ${msg.text ? "" : "hidden"}`}>
          {msg.text}
        </p>
      </div>
    </div>
  );
}