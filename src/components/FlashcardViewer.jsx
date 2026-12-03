"use client";

import { useState } from "react";

// cards: [{ front, back }]
export default function FlashcardViewer({ cards }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const c = cards[i];

  const go = (d) => {
    setFlipped(false);
    setI((x) => Math.min(cards.length - 1, Math.max(0, x + d)));
  };
  const flip = () => setFlipped((f) => !f);

  const face =
    "absolute inset-0 grid place-items-center rounded-2xl p-6 text-center text-xl font-extrabold leading-9 text-white shadow-[0_6px_0_rgba(0,0,0,0.25)] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";
  const nav =
    "rounded-xl border-2 border-[#46178f] bg-white px-4 py-2 font-extrabold text-[#46178f] transition disabled:opacity-40";

  return (
    <div className="grid justify-items-center gap-4">
      <div
        role="button"
        tabIndex={0}
        aria-label="اقلب الكارت"
        onClick={flip}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), flip())}
        className="h-64 w-full max-w-md cursor-pointer [perspective:1000px] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#ffd23f] rounded-2xl"
      >
        <div
          className={`relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d] ${
            flipped ? "[transform:rotateY(180deg)]" : ""
          }`}
        >
          <div className={`${face} bg-gradient-to-br from-[#1368ce] to-[#46178f]`}>{c.front}</div>
          <div className={`${face} bg-gradient-to-br from-[#e21b3c] to-[#ff7a1a] [transform:rotateY(180deg)]`}>{c.back}</div>
        </div>
      </div>

      <p className="text-sm font-semibold opacity-70">
        {i + 1} / {cards.length} — دوس على الكارت عشان تقلبه
      </p>

      <div className="flex gap-3">
        <button type="button" className={nav} onClick={() => go(-1)} disabled={i === 0}>
          → السابق
        </button>
        <button type="button" className={nav} onClick={() => go(1)} disabled={i === cards.length - 1}>
          التالي ←
        </button>
      </div>
    </div>
  );
}