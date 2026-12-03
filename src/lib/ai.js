import { z } from "zod";

const str = (max) => z.string().trim().min(1).max(max);
// الموديل أحياناً بيرجّع null أو "" للحقول الاختيارية، فبنعتبرها فاضية بدل ما نرفض الرد كله
// والشرح والسياق بنقصّهم لو طوّلوا بدل ما نرفض الرد
const empty = (v) => (v == null || v === "" ? undefined : v);
const cut = (max) => z.preprocess(empty, z.string().trim().transform((s) => s.slice(0, max)).optional());
const explanation = cut(500);
const context = cut(2500); // القطعة أو الحالة أو البيانات اللي السؤال معتمد عليها
const idx = z.preprocess((v) => (typeof v === "string" && /^\d$/.test(v) ? Number(v) : v), z.number().int().min(0).max(3));
const bool = z.preprocess((v) => (v === "true" ? true : v === "false" ? false : v), z.boolean());

// شكل الرد المتوقع من الـ AI لكل نوع
const SCHEMAS = {
  mcq: z.object({
    context,
    text: str(1500),
    options: z.array(str(500)).length(4),
    answer: idx,
    explanation,
  }),
  tf: z.object({ context, text: str(1500), answer: bool, explanation }),
  flash: z.object({ front: str(500), back: str(800) }),
};

const outSchema = (type) =>
  z.object({
    title: z.string().trim().max(100).optional(),
    questions: z.array(SCHEMAS[type]).min(1),
  });

// لو النص أطول من الحد، بناخد 4 أجزاء موزّعة على الملف كله بدل أول الملف بس
export function sample(text, max) {
  if (text.length <= max) return text;
  const k = 4;
  const size = Math.floor(max / k);
  const step = Math.floor((text.length - size) / (k - 1));
  return Array.from({ length: k }, (_, i) => text.slice(i * step, i * step + size)).join("\n…\n");
}

// بنحدد لغة الملف من الحروف، علشان نفرض نفس اللغة على الأسئلة ومنترجمش
function detectLang(text) {
  const ar = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  return ar > en ? "Arabic" : "English";
}

const CONTEXT_RULE = `- If a question depends on a reading passage, case study, scenario, data, numbers or a table, copy that material in full into "context" (repeat it for every question that needs it). "text" must make sense together with "context". NEVER write things like "according to the passage" or "based on the data above" unless that material is actually inside "context". When the question stands alone, omit "context" entirely (never write null, empty text or the word optional).
- When the text contains exercises, problems, passages, case studies, journal entries or financial data, build the questions FROM them and put the complete exercise (every number and fact) in "context". Prefer these over pure theory questions.
- If a question needs a calculation, put every number it needs in "context" or "text", compute carefully, and make sure the correct option is mathematically right. Do the calculation step by step in "work" BEFORE choosing "answer" ("work" is only for checking and is never shown to students).`;

const SPECS = {
  mcq: {
    task: (n) => `write ${n} multiple-choice questions`,
    rules: `- Each question has exactly 4 options: one correct and three plausible wrong ones (not obviously wrong).
- "answer" is the index (0 to 3) of the correct option. Spread the correct answers across different positions.
${CONTEXT_RULE}
- "explanation": one short sentence explaining why the answer is correct, based on the text.`,
    shape: `{"title":"...","questions":[{"context":"...","text":"...","options":["...","...","...","..."],"work":"...","answer":0,"explanation":"..."}]}`,
    example: `{"context":"On 1 January, Nile Co. bought equipment for $12,000. It has a useful life of 5 years and no residual value. Nile Co. uses the straight-line method.","text":"What is the depreciation expense for the first year?","options":["$1,200","$2,400","$3,000","$12,000"],"work":"12,000 / 5 = 2,400","answer":1,"explanation":"Straight-line depreciation = (12,000 - 0) / 5 = 2,400 per year."}`,
  },
  tf: {
    task: (n) => `write ${n} true/false statements`,
    rules: `- Each item is ONE clear statement (not a question) in "text" that is exactly true or false.
- "answer" is true or false. About half should be true and half false; the false ones should be plausible distortions of facts from the text, never silly.
${CONTEXT_RULE}
- "explanation": one short sentence explaining why the statement is true or false, based on the text.`,
    shape: `{"title":"...","questions":[{"context":"...","text":"...","work":"...","answer":true,"explanation":"..."}]}`,
  },
  flash: {
    task: (n) => `write ${n} flashcards`,
    rules: `- "front": a short question or a term. "back": the answer or definition in one or two sentences.
- One idea per card, no duplicates.`,
    shape: `{"title":"...","questions":[{"front":"...","back":"..."}]}`,
  },
};

const prompt = (text, n, type, lang) => `You are a teacher who writes study material. Using ONLY the text below (no outside knowledge), ${SPECS[type].task(n)}.

LANGUAGE: the source text is in ${lang}. Write the title and every question, option, statement, explanation and flashcard side in ${lang} only. Never translate anything into another language, and keep technical terms exactly as they appear in the text.

RULES:
${SPECS[type].rules}
- Focus on the important concepts and skills. If the text contains exercises, passages, case studies or data, base questions on them. Avoid questions about page numbers or file layout.
- Write every item like a normal exam question. Never refer to "the text", "the document", "the chapter" or "the file" unless that material is itself included in "context".
- "title": a short title for the quiz.

Return JSON only, in exactly this shape:
${SPECS[type].shape}
${SPECS[type].example ? `\nExample of ONE good item (it only shows the format and the idea of a self-contained question; never reuse its content):\n${SPECS[type].example}\n` : ""}
TEXT:
${text}`;

// أي مزوّد بيدعم شكل OpenAI (chat/completions) بيشتغل بالدالة دي: Groq وMistral وOpenRouter وغيرهم
async function chat({ name, url, key, model }, p, n) {
  const body = {
    model,
    messages: [{ role: "user", content: p }],
    temperature: 0.2, // قليلة علشان الأسئلة والإجابات تبقى دقيقة
    // سقف معقول للرد علشان الطلب ما يعدّيش حد التوكنز في الدقيقة
    max_tokens: Math.min(6000, 600 + n * 350),
  };
  if (process.env.AI_JSON_MODE !== "off") body.response_format = { type: "json_object" };
  // موديلات gpt-oss بتفكّر قبل ما ترد، ولو فكّرت كتير الرد بيطلع فاضي (json_validate_failed)
  if (model.startsWith("openai/gpt-oss")) body.reasoning_effort = "low";
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(`${name} ${r.status} ${(await r.text()).slice(0, 300)}`);
  const content = (await r.json()).choices?.[0]?.message?.content;
  // موديلات التفكير (زي magistral) بترجّع الرد كقايمة أجزاء: بناخد جزء النص بس
  if (Array.isArray(content)) return content.filter((c) => c?.type === "text").map((c) => c.text).join("");
  return content;
}

async function gemini(p) {
  const model = process.env.GEMINI_MODEL || "gemini-3.7-flash";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": process.env.GEMINI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: p }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw new Error(`gemini ${r.status} ${(await r.text()).slice(0, 300)}`);
  return (await r.json()).candidates?.[0]?.content?.parts?.map((x) => x.text).join("");
}

// سؤال بيقول "حسب البيانات اللي فوق" من غير ما يكون معاه بيانات = سؤال ناقص، بنشيله
const REF =
  /\b(the )?(above|following|given) (data|information|table|passage|text|statements?|transactions?|figures|entries|scenario|case)\b|\b(according to|based on|from|using) the (passage|text|data|table|information|scenario|case|figures)\b|(القطعة|البيانات|الجدول|المعلومات) (السابقة|الآتية|التالية|أعلاه)|(حسب|بناءً على|بناء على|من) (القطعة|البيانات|الجدول)|\b(mentioned|described|discussed|stated|shown|presented|given|listed) in the (text|passage|chapter|data|table|example|scenario|case|reading)\b|\b(in|from) the (text|passage|reading|chapter)\b/i;
// سؤال اختياراته كلها مبالغ وهو نفسه من غير أي رقم ومن غير context = بيانات ناقصة (زي "إجمالي الأصول لشركة كذا")
const AMOUNT = /\d{1,3}(,\d{3})+|\d{4,}|[$£€]|\bL\.?E\.?\b|\bEGP\b|جنيه/i;
const needsData = (q) =>
  Array.isArray(q.options) && q.options.length === 4 && !/\d/.test(q.text || "") && q.options.every((o) => AMOUNT.test(o));
const dangling = (q) => !q.context && (REF.test(q.text || "") || needsData(q));

const clean = (c) => {
  const t = (c || "").trim();
  return !t || /^\(?(optional|none|null|n\/a)\)?\.?$/i.test(t) ? undefined : t;
};

// بيشيل المكرر ويحوّل كل نوع للشكل اللي الموقع بيعرضه
function normalize(type, items, n) {
  const seen = new Set();
  const out = [];
  for (const q of items) {
    const key = (q.text || q.front).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    if (type === "mcq") {
      if (new Set(q.options.map((o) => o.toLowerCase())).size !== 4) continue;
      out.push({ ...q, context: clean(q.context) });
    } else if (type === "tf") {
      // صح/غلط بيتخزّن كسؤال باختيارين: 0 = صح، 1 = غلط
      const ar = /[\u0600-\u06FF]/.test(q.text);
      out.push({
        context: clean(q.context),
        text: q.text,
        options: ar ? ["صح", "غلط"] : ["True", "False"],
        answer: q.answer ? 0 : 1,
        explanation: q.explanation,
      });
    } else {
      out.push({ type: "flash", front: q.front, back: q.back });
    }
  }
  const good = out.filter((q) => !dangling(q));
  return (good.length ? good : out).slice(0, n);
}

// المزوّدين المتاحين. بيشتغل منهم بس اللي ليه مفتاح في .env.local، وبالترتيب اللي في AI_ORDER
const PROVIDERS = {
  mistral: {
    key: "MISTRAL_API_KEY",
    run: (p, n) =>
      chat(
        {
          name: "mistral",
          url: "https://api.mistral.ai/v1/chat/completions",
          key: process.env.MISTRAL_API_KEY,
          model: process.env.MISTRAL_MODEL || "mistral-small-latest",
        },
        p,
        n
      ),
  },
  groq: {
    key: "GROQ_API_KEY",
    run: (p, n) =>
      chat(
        {
          name: "groq",
          url: "https://api.groq.com/openai/v1/chat/completions",
          key: process.env.GROQ_API_KEY,
          model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        },
        p,
        n
      ),
  },
  "groq-backup": {
    key: "GROQ_API_KEY",
    run: (p, n) =>
      chat(
        {
          name: "groq-backup",
          url: "https://api.groq.com/openai/v1/chat/completions",
          key: process.env.GROQ_API_KEY,
          model: "openai/gpt-oss-20b",
        },
        p,
        n
      ),
  },
  // أي مزوّد تاني بشكل OpenAI (OpenRouter مثلاً): AI_BASE_URL وAI_API_KEY وAI_MODEL
  custom: {
    key: "AI_API_KEY",
    run: (p, n) =>
      chat(
        {
          name: "custom",
          url: `${(process.env.AI_BASE_URL || "").replace(/\/+$/, "")}/chat/completions`,
          key: process.env.AI_API_KEY,
          model: process.env.AI_MODEL || "",
        },
        p,
        n
      ),
  },
  gemini: { key: "GEMINI_API_KEY", run: (p) => gemini(p) },
};

function activeProviders() {
  const order = (process.env.AI_ORDER || "mistral,groq,custom,groq-backup").split(",").map((x) => x.trim());
  return order.filter((name) => PROVIDERS[name] && process.env[PROVIDERS[name].key]).map((name) => [name, PROVIDERS[name].run]);
}

// بيجرّب المزوّدين بالترتيب (AI_ORDER)، وكل واحد بنعيد معاه مرة لو الفشل مؤقت
// parse بياخد الـ JSON ويرجّع النتيجة، أو null لو الرد مش مفيد
async function runChain(p, n, parse, ctx) {
  const providers = activeProviders();
  if (!providers.length) throw new Error("مفيش مفتاح AI متظبط على السيرفر.");

  outer: for (const [name, fn] of providers) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      if (Date.now() - ctx.started > ctx.budget) break outer; // الاستضافة بتقطع الطلب بعد 60 ثانية
      try {
        const raw = String(await fn(p, n)).replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
        const value = parse(JSON.parse(raw));
        if (value) return { name, value };
        console.error(`ai ${name} returned no usable result`);
        ctx.errors.push(`${name}: no usable result`);
      } catch (e) {
        const msg = String(e?.message || e);
        // بنطبع السبب في الـ terminal وبنكمّل
        console.error(`ai ${name} failed (attempt ${attempt}):`, msg);
        ctx.errors.push(`${name}: ${msg.replace(/\s+/g, " ").slice(0, 220)}`);
        if (/\b(401|403|404)\b/.test(msg)) break; // مفتاح أو موديل غلط: الإعادة ملهاش لازم
      }
      if (attempt === 1) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  return null;
}

const VerifyOut = z.object({
  results: z.array(
    z.object({
      id: z.coerce.number(),
      answer: z.preprocess((v) => (v == null ? -1 : v), z.coerce.number()),
    })
  ),
});

// فحص تاني: الموديل بيحل كل سؤال لوحده من غير ما يشوف الإجابة، وأي سؤال إجابته مختلفة عن المفتاح بيتشال
async function verify(text, questions, ctx) {
  const items = questions.map((q, i) => ({ id: i, context: q.context, text: q.text, options: q.options }));
  const p = `You are a strict examiner checking an answer key. For each question below, decide which option is correct, using ONLY the source text (plus standard accounting and math rules for calculations). Solve every calculation step by step yourself before answering.
If no option is correct, or more than one option is correct, or the question cannot be answered from the information given, answer -1.

Return JSON only, in exactly this shape ("answer" is the 0-based option index, or -1):
{"results":[{"id":0,"work":"short working","answer":0}]}

QUESTIONS:
${JSON.stringify(items)}

SOURCE TEXT:
${text}`;

  const res = await runChain(p, items.length, (raw) => {
    const arr = VerifyOut.parse(raw).results;
    return arr.length ? arr : null;
  }, ctx);
  if (!res) return null;

  const byId = new Map(res.value.map((r) => [r.id, r.answer]));
  // بنشيل بس السؤال اللي الفاحص جاوبه بإجابة مختلفة (أو -1). اللي مجاوبوش بنسيبه
  const kept = questions.filter((q, i) => !byId.has(i) || byId.get(i) === q.answer);
  console.log(`ai verify (${res.name}): kept ${kept.length} of ${questions.length}`);
  return kept.length ? kept : null;
}

// type: "mcq" (اختيار من متعدد) | "tf" (صح وغلط) | "flash" (فلاش كاردز)
export async function generateQuestions(text, n, type = "mcq") {
  if (!SPECS[type]) type = "mcq";
  const lang = detectLang(text);
  // بنطلب كام سؤال زيادة، لأن الفحص ممكن يشيل أسئلة إجابتها مش مظبوطة
  const ask = type === "flash" ? n : Math.min(n + 3, 25);
  const ctx = { errors: [], started: Date.now(), budget: 40000 }; // أسباب الفشل بتظهر في شاشة الخطأ وانتي شغالة local بس

  const gen = await runChain(
    prompt(text, ask, type, lang),
    ask,
    (raw) => {
      const data = outSchema(type).parse(raw);
      const questions = normalize(type, data.questions, ask);
      return questions.length ? { title: data.title || "", questions } : null;
    },
    ctx
  );

  if (!gen) {
    const detail = process.env.NODE_ENV !== "production" && ctx.errors.length ? ` [${ctx.errors.join(" | ")}]` : "";
    throw new Error("الـ AI مش متاح دلوقتي أو رجّع رد غلط. جرّب كمان شوية." + detail);
  }

  let questions = gen.value.questions;
  let verified = false;
  if (type !== "flash") {
    ctx.budget = 55000;
    try {
      const kept = await verify(text, questions, ctx);
      if (kept) {
        questions = kept;
        verified = true;
      }
    } catch (e) {
      console.error("ai verify failed:", e?.message || e);
    }
  }

  return { provider: gen.name, type, title: gen.value.title, questions: questions.slice(0, n), verified };
}