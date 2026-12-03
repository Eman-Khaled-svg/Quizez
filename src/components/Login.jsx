"use client";
import { useState } from "react";
import { login } from "@/app/actions";
import Shape from "@/components/Shape";
import { card, btn, TILES } from "@/lib/ui";

const LEN = 8; // عدد خانات الكود

export default function Login() {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const r = await login(new FormData(e.currentTarget)); // لو الكود صح بتحوّل الصفحة لوحدها
    setBusy(false);
    if (r?.error) setErr(r.error);
  }

  const active = Math.min(code.length, LEN - 1);

  return (
    <form onSubmit={onSubmit} className={`${card} mx-auto mt-8 grid w-full max-w-sm gap-6 p-7`}>
      <header className="grid gap-2">
        <div className="flex gap-2" aria-hidden="true">
          {TILES.map((t) => (
            <span key={t.shape} style={{ color: t.hex }}>
              <Shape kind={t.shape} className="h-6 w-6" />
            </span>
          ))}
        </div>
        <h1 className="text-3xl font-extrabold leading-tight">أهلاً بيك</h1>
        <p className="leading-7 text-[#1f1147]/70">اكتب الكود الشخصي اللي اخدته مني وابدأ حل.</p>
      </header>

      <div className="grid gap-2">
        {/* خانات الكود: إنبوت حقيقي شفاف فوق الخانات */}
        <div className="relative" dir="ltr">
          <div className="grid grid-cols-8 gap-1.5" aria-hidden="true">
            {Array.from({ length: LEN }).map((_, i) => {
              const isActive = focused && i === active;
              return (
                <div
                  key={i}
                  className={`flex h-12 items-center justify-center rounded-lg border-2 font-mono text-xl font-extrabold transition-colors ${
                    isActive
                      ? "border-[#46178f] bg-white text-[#46178f] ring-4 ring-[#46178f]/25"
                      : code[i]
                      ? "border-[#46178f] bg-[#46178f]/10 text-[#46178f]"
                      : "border-[#1f1147]/15 bg-[#f2f2f2]"
                  }`}
                >
                  {code[i] ?? ""}
                </div>
              );
            })}
          </div>
          <input
            name="code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\s/g, "").slice(0, LEN))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={LEN}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            autoFocus
            aria-label="الكود الشخصي"
            className="absolute inset-0 h-full w-full cursor-text opacity-0"
          />
        </div>

        <p role="alert" className={`min-h-6 text-sm font-semibold text-[#e21b3c] ${err ? "" : "invisible"}`}>
          {err || "."}
        </p>
      </div>

      <button disabled={busy} className={`${btn} w-full`}>
        {busy ? "جاري الدخول..." : "دخول"}
      </button>
    </form>
  );
}