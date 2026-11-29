"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";

type Job = {
  id:string; title:string; description:string; employment_type:string|null;
  workplace_type:string; location:string|null; country:string;
  experience_min:number|null; experience_max:number|null; salary_min:number|null;
  salary_max:number|null; salary_currency:string; skills:string[];
  openings:number; published_at:string|null; employer_name:string; industry:string|null;
};

export default function JobsClient(){
  const supabase=useMemo(()=>createClient(),[]);
  const [jobs,setJobs]=useState<Job[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [search,setSearch]=useState("");
  const [location,setLocation]=useState("");
  const [applying,setApplying]=useState<string|null>(null);
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    let active=true;
    supabase.from("public_jobs" as any).select("*").order("published_at",{ascending:false}).then(({data,error})=>{
      if(!active)return;
      if(error)setError("Job listings are temporarily unavailable. Please try again later.");
      else setJobs((data??[]) as Job[]);
      setLoading(false);
    });
    return ()=>{active=false;};
  },[supabase]);
  const visible=jobs.filter(j=>(j.title+" "+j.employer_name+" "+(j.industry??"")+" "+j.skills.join(" ")).toLowerCase().includes(search.toLowerCase())&&(j.location??"").toLowerCase().includes(location.toLowerCase()));
  const money=(n:number|null,c:string)=>n===null?"":new Intl.NumberFormat("en-IN",{style:"currency",currency:c,maximumFractionDigits:0}).format(n);
  return <main style={{minHeight:"100vh",background:"#f7f5f0",fontFamily:"Arial,sans-serif",color:"#17243a"}}>
    <nav style={{background:"#fff",borderBottom:"1px solid #e8e5de",padding:"18px 6%",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <Link href="/" style={{color:"#17243a",textDecoration:"none",letterSpacing:2,fontWeight:700}}>HUMANLINK <small style={{display:"block",fontSize:9,letterSpacing:3,color:"#a48751"}}>TALENT SOLUTIONS</small></Link>
      <Link href="/" style={{fontSize:13,color:"#9b7d49"}}>← Company website</Link>
    </nav>
    <section style={{background:"#101d32",color:"#fff",padding:"58px 7% 48px"}}>
      <p style={{fontSize:10,letterSpacing:3,color:"#d5bd87",fontWeight:700}}>CAREERS · INDIA</p>
      <h1 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:48,margin:"8px 0 12px"}}>Find your next opportunity.</h1>
      <p style={{maxWidth:620,color:"#c4ccd6",lineHeight:1.8,fontSize:14}}>Explore current opportunities shared by verified employers through HumanLink Talent Solutions.</p>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:26}}>
        <input aria-label="Search jobs" placeholder="Job title, company or skill" value={search} onChange={e=>setSearch(e.target.value)} style={searchStyle}/>
        <input aria-label="Filter by location" placeholder="City or location" value={location} onChange={e=>setLocation(e.target.value)} style={searchStyle}/>
      </div>
    </section>
    <section style={{padding:"36px 7%",maxWidth:1300,margin:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}><h2 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:27}}>Open opportunities</h2><span style={{fontSize:12,color:"#687386"}}>{loading?"Loading…":visible.length+" listings"}</span></div>
      {error&&<p role="alert" style={{color:"#a23b32"}}>{error}</p>}{notice&&<p role="status" style={{background:"#fff",padding:12,borderRadius:6}}>{notice}</p>}
      {!loading&&visible.length===0&&<div style={{background:"#fff",border:"1px solid #e8e5de",borderRadius:12,padding:28,color:"#687386"}}>No published vacancies match your search right now. Please check again soon.</div>}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(290px,1fr))",gap:16}}>
        {visible.map(job=><article key={job.id} style={{background:"#fff",border:"1px solid #e8e5de",borderRadius:12,padding:22}}>
          <p style={{fontSize:10,letterSpacing:2,color:"#a48751",fontWeight:700}}>{job.industry??"CAREER OPPORTUNITY"}</p>
          <h3 style={{fontFamily:"Georgia,serif",fontSize:22,fontWeight:400,margin:"8px 0"}}>{job.title}</h3>
          <p style={{fontSize:13,color:"#687386",margin:"0 0 14px"}}>{job.employer_name}</p>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",fontSize:11,color:"#485568"}}>
            <span style={chip}>{job.location??"Location flexible"}</span><span style={chip}>{job.workplace_type}</span><span style={chip}>{job.employment_type??"Employment type not specified"}</span>
          </div>
          <p style={{fontSize:12,color:"#687386",lineHeight:1.7,marginTop:16,whiteSpace:"pre-wrap"}}>{job.description.length>220?job.description.slice(0,220)+"…":job.description}</p>
          <p style={{fontSize:12,color:"#485568"}}>{job.experience_min!==null||job.experience_max!==null?("Experience: "+(job.experience_min??0)+"–"+(job.experience_max??"+")+" years"):"Experience: As per role"}{job.salary_min!==null||job.salary_max!==null?(" · "+money(job.salary_min,job.salary_currency)+(job.salary_max!==null?" – "+money(job.salary_max,job.salary_currency):"+")):""}</p>
          <p style={{fontSize:11,color:"#687386"}}>{job.openings} opening(s)</p>
          <button disabled={applying===job.id} onClick={async()=>{setNotice("");setApplying(job.id);try{const {data:{user}}=await supabase.auth.getUser();if(!user){window.location.assign("/portal/login");return;}const {error}=await supabase.rpc("apply_to_vacancy" as any,{p_vacancy_id:job.id} as any);if(error)throw error;setNotice("Your application was submitted. Your specific-employer consent was recorded.");}catch(e){setNotice(e instanceof Error?e.message:"Could not submit application.");}finally{setApplying(null);}}} style={{marginTop:14,padding:"11px 16px",background:"#14263e",color:"#fff",border:0,borderRadius:5,cursor:"pointer"}}>{applying===job.id?"Submitting…":"Apply securely"}</button>
        </article>)}
      </div>
      <p style={{fontSize:11,color:"#7b8492",lineHeight:1.7,marginTop:30}}>HumanLink Talent Solutions does not charge candidates registration or placement fees. Always verify the employer and never pay anyone to secure an interview or job.</p>
    </section>
    <footer style={{padding:"24px 7%",background:"#101d32",color:"#c4ccd6",fontSize:12,display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><span>© 2026 HumanLink Talent Solutions</span><Link href="/privacy" style={{color:"#d5bd87"}}>Privacy notice</Link></footer>
  </main>;
}
const searchStyle:React.CSSProperties={width:"min(100%,340px)",padding:"13px 14px",border:"1px solid #5a687c",borderRadius:6,background:"#fff",color:"#17243a",fontSize:13};
const chip:React.CSSProperties={background:"#f4f1e9",padding:"6px 9px",borderRadius:20,textTransform:"capitalize"};
