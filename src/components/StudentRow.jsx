"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteStudent, regenerateCode } from "@/app/actions";
import { btnSm, focusRing } from "@/lib/ui";

export default function StudentRow({ id, name, code }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  function regen() {
    const msg = code
      ? `تعمل كود جديد لـ ${name}؟ الكود القديم هيبطل يشتغل.`
      : `تعمل كود جديد لـ ${name}؟`;
    if (!confirm(msg)) return;
    start(async () => {
      await regenerateCode(id);
      router.refresh();
    });
  }

  function remove() {
    if (!confirm(`تحذف ${name}؟ مش هتقدر ترجّعه.`)) return;
    start(async () => {
      await deleteStudent(id);
      router.refresh();
    });
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="grid gap-1">
        <span className="font-extrabold">{name}</span>
        {code ? (
          <span dir="ltr" className="w-fit font-mono text-lg font-extrabold tracking-widest text-[#46178f]">
            {code}
          </span>
        ) : (
          <span className="text-sm text-[#1f1147]/60">الكود القديم مش محفوظ. اعملي كود جديد.</span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {code && (
          <button type="button" className={btnSm} onClick={copy}>
            {copied ? "تم النسخ" : "نسخ"}
          </button>
        )}
        <button type="button" className={btnSm} onClick={regen} disabled={pending}>
          كود جديد
        </button>
        <button
          type="button"
          className={`h-9 rounded-lg px-3 text-sm font-extrabold text-[#e21b3c] transition hover:bg-[#e21b3c]/10 disabled:opacity-50 ${focusRing}`}
          onClick={remove}
          disabled={pending}
        >
          حذف
        </button>
      </div>
    </li>
  );
}