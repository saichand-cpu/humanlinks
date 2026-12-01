import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

const modules = [
  { label: "Humi AI assistant", href: "/humi", detail: "Ask questions about candidates, employers, jobs and platform workflows" },
  { label: "Verification & publishing", href: "/app/review", detail: "Approve employers and publish reviewed vacancies" },
  { label: "Candidates", href: "/app/candidates", detail: "Consented candidate profiles and resume records" },
  { label: "Employers", href: "/app/employers", detail: "Verified client accounts and contacts" },
  { label: "Vacancies", href: "/app/vacancies", detail: "Job requisitions and public listings" },
  { label: "Submissions", href: "/app/submissions", detail: "Employer-specific candidate introductions" },
  { label: "Interviews", href: "/app/interviews", detail: "Schedules, outcomes and feedback" },
  { label: "Placements", href: "/app/placements", detail: "Joining status and agreed fees" },
  { label: "Invoices", href: "/app/invoices", detail: "Billing and payment tracking" },
  { label: "Reports", href: "/app/reports", detail: "Recruitment funnel and operations" },
];

export default async function StaffDashboard() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) redirect("/login?setup=required");

  const cookieStore = await cookies();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items: { name: string; value: string; options?: any }[]) => {
        try { items.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch {}
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: member } = await supabase.from("staff_members")
    .select("display_name,role,is_active").eq("user_id", user.id).maybeSingle();

  if (!member || !member.is_active) {
    return <main style={{minHeight:"100vh",background:"#f5f3ee",fontFamily:"Arial",padding:32,color:"#142238"}}>
      <div style={{maxWidth:680,margin:"10vh auto",background:"#fff",padding:36,border:"1px solid #e7e1d5",borderRadius:16}}>
        <p style={{letterSpacing:3,color:"#a48751",fontSize:11,fontWeight:700}}>HUMANLINK · TALENT SOLUTIONS</p>
        <h1>Access pending</h1>
        <p>Your sign-in is valid, but this account has not yet been approved as a staff member. No recruitment records are available to this account.</p>
        <p style={{color:"#687386",fontSize:13}}>Signed in as {user.email ?? "verified user"}</p>
        <a href="/auth/signout" style={{color:"#a48751"}}>Sign out</a>
      </div>
    </main>;
  }

  const count = async (table: string) => {
    const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
    return error ? "—" : String(count ?? 0);
  };
  const [candidates, employers, vacancies, interviews, placements, invoices] = await Promise.all([
    count("candidate_profiles"), count("employers"), count("vacancies"),
    count("interviews"), count("placements"), count("invoices")
  ]);

  const metrics = [
    ["Candidates", candidates], ["Employers", employers], ["Vacancies", vacancies],
    ["Interviews", interviews], ["Placements", placements], ["Invoices", invoices]
  ];

  return <main style={{minHeight:"100vh",background:"#f4f5f7",fontFamily:"Arial,sans-serif",color:"#17243a"}}>
    <header style={{background:"#101d32",color:"#fff",padding:"22px 5%",display:"flex",justifyContent:"space-between",alignItems:"center",gap:20,flexWrap:"wrap"}}>
      <div><b style={{letterSpacing:2}}>HUMANLINK</b><div style={{fontSize:10,letterSpacing:3,color:"#d5bd87",marginTop:5}}>TALENT SOLUTIONS · RECRUITMENT CRM</div></div>
      <div style={{fontSize:13}}>{member.display_name} · {member.role} &nbsp; <a href="/auth/signout" style={{color:"#d5bd87"}}>Sign out</a></div>
    </header>
    <section style={{padding:"36px 5%",maxWidth:1440,margin:"0 auto"}}>
      <p style={{fontSize:11,letterSpacing:2,color:"#a48751",fontWeight:700}}>SECURE WORKSPACE</p>
      <h1 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:38,margin:"8px 0"}}>Recruitment overview</h1>
      <p style={{color:"#687386",fontSize:14}}>Live figures from your Talent Solutions database. No demo or sample records are included.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginTop:28}}>
        {metrics.map(([label,value])=><article key={label} style={{background:"#fff",padding:22,border:"1px solid #e4e7ec",borderRadius:12}}>
          <div style={{fontSize:12,color:"#687386"}}>{label}</div><b style={{display:"block",fontSize:30,marginTop:12}}>{value}</b><small style={{color:"#9a7b3e"}}>Database count</small>
        </article>)}
      </div>
      <h2 style={{fontSize:18,margin:"38px 0 16px"}}>Workspace modules</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:14}}>
        {modules.map(item=><Link key={item.href} href={item.href} style={{background:"#fff",border:"1px solid #e4e7ec",borderRadius:12,padding:22,textDecoration:"none",color:"#17243a"}}>
          <b>{item.label} <span style={{float:"right",color:"#a48751"}}>↗</span></b><p style={{fontSize:12,color:"#687386",lineHeight:1.6,marginBottom:0}}>{item.detail}</p>
        </Link>)}
      </div>
      <p style={{marginTop:28,fontSize:12,color:"#7b8492"}}>Candidate records and CVs are restricted to authorised staff. Do not import data obtained from job portals unless its source terms and candidate permissions allow the intended use.</p>
    </section>
  </main>;
}
