import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export default async function StaffDashboard() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) redirect("/login?setup=required");

  const cookieStore = cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Server Components cannot write cookies; middleware refreshes sessions.
        }
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("staff_profiles")
    .select("full_name,role,active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile || !profile.active) {
    return <main style={{ padding: 40, fontFamily: "Arial" }}><h1>Access pending</h1><p>Your account is authenticated but has not been approved as HumanLink staff. Contact the owner.</p></main>;
  }

  const links = [["Employers", "employers"], ["Vacancies", "vacancies"], ["Candidates", "candidates"], ["Submissions", "submissions"], ["Interviews", "interviews"], ["Placements", "placements"], ["Invoices", "invoices"]];
  return <main style={{ minHeight: "100vh", background: "#f5f6f8", fontFamily: "Arial", color: "#17243a" }}>
    <header style={{ padding: 24, background: "#101d32", color: "#fff", display: "flex", justifyContent: "space-between" }}><div><b>HUMANLINK · TALENT CRM</b><div style={{ fontSize: 12, color: "#d5bd87" }}>Secure recruitment workspace</div></div><div>{profile.full_name} · {profile.role}</div></header>
    <section style={{ padding: 32 }}><h1>Recruitment dashboard</h1><p>Welcome back. Your access is controlled by your assigned staff role.</p><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14, marginTop: 24 }}>{links.map(([label, slug]) => <article key={slug} style={{ padding: 22, background: "#fff", border: "1px solid #e3e6eb", borderRadius: 8 }}><h3>{label}</h3><p style={{ fontSize: 13, color: "#687386" }}>Workspace module</p><span style={{ fontSize: 12, color: "#9a7b3e" }}>Foundation configured</span></article>)}</div><p style={{ marginTop: 28, fontSize: 13, color: "#687386" }}>Operational forms, reporting and workflows will be enabled after the dedicated database migration and permission tests are completed.</p></section>
  </main>;
}
