import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { getProfile } from "@/lib/profile";
import { logout } from "../actions";
import Avatar from "@/components/Avatar";
import AvatarPicker from "@/components/AvatarPicker";
import ProfileForm from "@/components/ProfileForm";
import DeleteAccount from "@/components/DeleteAccount";
import Icon from "@/components/Icon";
import { card, btnGhost } from "@/lib/ui";

export const dynamic = "force-dynamic";

const pctColor = (p) => (p >= 80 ? "#26890c" : p >= 50 ? "#d89e00" : "#e21b3c");

const H2 = ({ icon, children }) => (
  <h2 className="mb-3 text-lg font-extrabold">
    <Icon n={icon} className="me-2 text-[#46178f]" />
    {children}
  </h2>
);

export default async function Profile() {
  const user = await getUser();
  if (!user || user.admin) redirect("/");

  // كل الأرقام من بياناتك إنت بس (ownerId)، ومحدش غيرك يفتح الصفحة دي
  const { avatar, stats, badges, history } = await getProfile(user.uid);
  const earned = badges.filter((b) => b.earned).length;

  const tiles = [
    { icon: "fa-layer-group", label: "كويزاتك", value: stats.created, bg: "bg-[#1368ce]" },
    { icon: "fa-bolt", label: "محاولات", value: stats.tries, bg: "bg-[#d89e00]" },
    { icon: "fa-chart-line", label: "المتوسط", value: stats.tries ? `${stats.avg}%` : "—", bg: "bg-[#26890c]" },
    { icon: "fa-trophy", label: "أعلى نتيجة", value: stats.tries ? `${stats.best}%` : "—", bg: "bg-[#e21b3c]" },
  ];

  return (
    <div className="grid gap-5">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">حسابي</h1>
        <Link href="/" className={btnGhost}>
          <Icon n="fa-house" /> الرئيسية
        </Link>
      </header>

      <div className={`${card} !mb-0 flex items-center gap-4`}>
        <Avatar avatar={avatar} />
        <div className="min-w-0">
          <b dir="auto" className="block truncate text-2xl font-extrabold">
            {user.name}
          </b>
          <span className="text-sm text-[#1f1147]/60">
            <Icon n="fa-lock" className="me-1" /> الصفحة دي ليك إنت بس
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((s) => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4 text-white shadow-[0_5px_0_rgba(0,0,0,0.28)]`}>
            <Icon n={s.icon} className="text-xl opacity-90" />
            <div className="mt-2 text-3xl font-extrabold leading-none">{s.value}</div>
            <div className="mt-1 text-sm font-bold opacity-90">{s.label}</div>
          </div>
        ))}
      </div>

      <section className={card}>
        <H2 icon="fa-medal">
          الإنجازات <span className="text-sm font-bold text-[#1f1147]/60">({earned} من {badges.length})</span>
        </H2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-xl p-3 text-center ${b.earned ? "text-white" : "bg-[#1f1147]/10 text-[#1f1147]/60"}`}
              style={b.earned ? { background: b.color } : undefined}
            >
              <Icon n={b.earned ? b.icon : "fa-lock"} className="text-2xl" />
              <div className="mt-1 text-sm font-extrabold">{b.label}</div>
              <div className="text-xs opacity-85">{b.earned ? "مفتوحة" : b.hint}</div>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <H2 icon="fa-clock-rotate-left">آخر المحاولات</H2>
        {history.length === 0 ? (
          <p className="py-3 text-center text-[#1f1147]/60">لسه ما حليتش أي كويز. ابدأ وهتظهر نتايجك هنا.</p>
        ) : (
          <ul className="divide-y divide-[#1f1147]/10">
            {history.map((h) => (
              <li key={h.id} className="flex items-center gap-3 py-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg text-sm font-extrabold text-white" style={{ background: pctColor(h.pct) }}>
                  {h.pct}%
                </span>
                <div className="min-w-0 flex-1">
                  <b dir="auto" className="block truncate font-extrabold">
                    {h.title}
                  </b>
                  <span className="text-xs font-semibold text-[#1f1147]/60">
                    {new Date(h.at).toLocaleDateString("ar-EG", { day: "numeric", month: "short", timeZone: "Africa/Cairo" })} · {h.score}/{h.total}
                    {h.first && (
                      <>
                        {" "}
                        · <Icon n="fa-medal" className="text-[#d89e00]" /> أول محاولة
                      </>
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <H2 icon="fa-palette">الأفاتار</H2>
        <AvatarPicker initial={avatar} />
      </section>

      <section className={card}>
        <H2 icon="fa-user-pen">تعديل الاسم</H2>
        <ProfileForm name={user.name} />
      </section>

      <section className={card}>
        <H2 icon="fa-shield-halved">الخصوصية والبيانات</H2>
        <p className="mb-4 text-sm leading-7 text-[#1f1147]/70">كويزاتك ونتايجك خاصة بيك، ومحدش من زمايلك يشوفها غير اسمك ونقاطك في المتصدرين.</p>
        <DeleteAccount />
      </section>

      <form action={logout}>
        <button className={btnGhost}>
          <Icon n="fa-right-from-bracket" /> تسجيل الخروج
        </button>
      </form>
    </div>
  );
}