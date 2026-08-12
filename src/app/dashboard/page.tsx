import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Double-check: if middleware somehow let an unauthenticated user through,
  // redirect to login. This also serves as a server-side guard.
  if (!user) {
    redirect("/login");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-[#1B2A4A]">
        Dashboard
      </h1>
      <p className="mt-2 text-sm text-[#6B7280]">
        Welcome, {user.email}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <p className="text-sm font-medium text-[#6B7280]">Proposals</p>
          <p className="mt-1 text-3xl font-bold text-[#1B2A4A]">0</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <p className="text-sm font-medium text-[#6B7280]">Knowledge Entries</p>
          <p className="mt-1 text-3xl font-bold text-[#1B2A4A]">0</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <p className="text-sm font-medium text-[#6B7280]">Win Rate</p>
          <p className="mt-1 text-3xl font-bold text-[#1B2A4A]">--</p>
        </div>
      </div>
    </div>
  );
}
