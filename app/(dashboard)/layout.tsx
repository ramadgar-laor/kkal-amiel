import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { IdleLogout } from "@/components/idle-logout";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <IdleLogout />
      {children}
    </div>
  );
}
