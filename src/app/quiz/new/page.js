import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import NewQuizChooser from "@/components/NewQuizChooser";

export const dynamic = "force-dynamic";

export default async function NewQuiz() {
  const user = await getUser();
  if (!user || user.admin) redirect("/");
  return <NewQuizChooser />;
}