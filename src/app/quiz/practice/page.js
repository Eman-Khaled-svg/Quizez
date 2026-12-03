import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import Practice from "@/components/Practice";

export const dynamic = "force-dynamic";

export default async function PracticePage() {
  const user = await getUser();
  if (!user || user.admin) redirect("/");
  return <Practice />;
}