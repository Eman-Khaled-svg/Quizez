import Link from "next/link";
import "./globals.css";

export const metadata = { title: "كويزاتي", description: "اعمل كويزات وحلّها" };

// خلفية بنفسجي فيها أشكال خفيفة جدًا
const svg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' fill='white' fill-opacity='.07'><polygon points='34,22 52,54 16,54'/><polygon points='140,20 158,38 140,56 122,38'/><circle cx='44' cy='140' r='17'/><rect x='122' y='122' width='32' height='32' rx='4'/></svg>";
const pattern = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
      </head>
      <body
        className="min-h-screen bg-[#46178f] text-white"
        style={{
          fontFamily: "'Cairo', system-ui, sans-serif",
          backgroundImage: `radial-gradient(60rem 30rem at 50% -10%, rgba(255,255,255,.14), transparent), ${pattern}`,
          backgroundAttachment: "fixed",
        }}
      >
        <header className="mx-auto flex max-w-3xl items-center px-4 pt-6 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-[#ff9f1c]"
          >
            <span className="grid h-11 w-11 -rotate-6 place-items-center rounded-xl bg-white text-2xl font-extrabold text-[#46178f] shadow-[0_4px_0_rgba(0,0,0,0.25)]">
              ؟
            </span>
            <b className="text-2xl font-extrabold">كويزاتي</b>
          </Link>
        </header>
        <main className="mx-auto max-w-3xl p-4 sm:p-6">{children}</main>
      </body>
    </html>
  );
}