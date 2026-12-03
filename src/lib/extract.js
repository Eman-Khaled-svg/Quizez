import JSZip from "jszip";

const decode = (s) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

const userError = (msg) => Object.assign(new Error(msg), { user: true });

// بيحوّل الملف لنص عادي. الملف نفسه ما بيتخزنش في أي مكان.
export async function fileToText(file) {
  const name = (file.name || "").toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  let text = "";

  if (name.endsWith(".pdf")) {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    text = (await extractText(pdf, { mergePages: true })).text;
  } else if (name.endsWith(".docx")) {
    const mammoth = (await import("mammoth")).default;
    text = (await mammoth.extractRawText({ buffer: buf })).value;
  } else if (name.endsWith(".pptx")) {
    const zip = await JSZip.loadAsync(buf);
    const num = (f) => parseInt(f.match(/(\d+)\.xml$/)[1], 10);
    const slides = Object.keys(zip.files)
      .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => num(a) - num(b));
    const parts = [];
    for (const f of slides) {
      const xml = await zip.files[f].async("string");
      parts.push([...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decode(m[1])).join(" "));
    }
    text = parts.join("\n");
  } else if (name.endsWith(".txt") || name.endsWith(".md")) {
    text = buf.toString("utf8");
  } else {
    throw userError("نوع الملف مش مدعوم. ارفع PDF أو DOCX أو PPTX أو TXT.");
  }

  text = text.replace(/\s+/g, " ").trim();
  if (text.length < 200) throw userError("الملف مفيهوش نص كفاية. لو هو صور أو سكانر، الـ AI مش هيقدر يقراه.");
  return text;
}