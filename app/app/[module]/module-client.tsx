"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

type Row = Record<string, any>;
const config: Record<string,{title:string;table:string;columns:string[];labels:string[]}> = {
  candidates:{title:"Candidates",table:"candidate_profiles",columns:["full_name","email","phone","city","pipeline_status","source_permission_status"],labels:["Name","Email","Phone","City","Pipeline","Consent"]},
  employers:{title:"Employers",table:"employers",columns:["company_name","industry","contact_name","company_email","status"],labels:["Company","Industry","Contact","Email","Status"]},
  vacancies:{title:"Vacancies",table:"vacancies",columns:["title","location","employment_type","workplace_type","openings","status"],labels:["Role","Location","Employment","Workplace","Openings","Status"]},
  submissions:{title:"Candidate submissions",table:"candidate_submissions",columns:["candidate_id","vacancy_id","employer_id","submitted_at","status"],labels:["Candidate ID","Vacancy ID","Employer ID","Submitted","Status"]},
  interviews:{title:"Interviews",table:"interviews",columns:["submission_id","scheduled_at","mode","interviewer","status"],labels:["Submission ID","Schedule","Mode","Interviewer","Status"]},
  placements:{title:"Placements",table:"placements",columns:["submission_id","joining_date","agreed_fee","currency","status"],labels:["Submission ID","Joining date","Fee","Currency","Status"]},
  invoices:{title:"Invoices",table:"invoices",columns:["invoice_number","employer_id","issue_date","due_date","total","status"],labels:["Invoice","Employer ID","Issued","Due","Total","Status"]},
  reports:{title:"Audit activity",table:"audit_events",columns:["action","entity_type","entity_id","actor_id","created_at"],labels:["Action","Record type","Record ID","Staff ID","Date"]},
};

export default function ModuleClient({module}:{module:string}) {
  const item=config[module];
  const [rows,setRows]=useState<Row[]>([]);
  const [employers,setEmployers]=useState<Row[]>([]);
  const [submissions,setSubmissions]=useState<Row[]>([]);
  const [placements,setPlacements]=useState<Row[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [show,setShow]=useState(false);
  const [busy,setBusy]=useState(false);
  const [search,setSearch]=useState("");
  const [form,setForm]=useState<Record<string,string>>({});
  const supabase=useMemo(()=>createClient(),[]);

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    const {data,error}=await supabase.from(item.table as any).select("*").order("created_at",{ascending:false}).limit(100);
    if(error){setError(error.message);setRows([]);}else setRows((data??[]) as Row[]);
    if(["vacancies","invoices"].includes(module)){
      const result=await supabase.from("employers").select("id,company_name,status").order("company_name");
      if(!result.error)setEmployers((result.data??[]) as Row[]);
    }
    if(["interviews","placements"].includes(module)){
      const result=await supabase.from("candidate_submissions").select("id,candidate_id,vacancy_id,employer_id,status,consent_id").order("submitted_at",{ascending:false}).limit(500);
      if(!result.error)setSubmissions((result.data??[]) as Row[]);
    }
    if(module==="invoices"){
      const result=await supabase.from("placements").select("id,submission_id,agreed_fee,currency,status").order("created_at",{ascending:false});
      if(!result.error)setPlacements((result.data??[]) as Row[]);
    }
    setLoading(false);
  },[item.table,module,supabase]);
  useEffect(()=>{void load();},[load]);

  const filtered=rows.filter(row=>item.columns.some(key=>String(row[key]??"").toLowerCase().includes(search.toLowerCase())));
  const canAdd=["candidates","employers","vacancies","interviews","placements","invoices"].includes(module);

  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");
    try{
      if(module==="candidates"){
        if(form.confirmed!=="yes"||!form.evidence?.trim())throw new Error("Confirm that the candidate gave permission and record how and when it was received.");
        const {error}=await supabase.rpc("create_candidate_with_consent",{
          p_full_name:form.full_name,p_email:form.email||null,p_phone:form.phone||null,p_city:form.city||null,
          p_desired_roles:(form.desired_roles||"").split(",").map(x=>x.trim()).filter(Boolean),
          p_skills:(form.skills||"").split(",").map(x=>x.trim()).filter(Boolean),
          p_qualification:form.qualification||null,p_experience_years:form.experience_years?Number(form.experience_years):null,
          p_source:form.source||"direct",p_notice_version:"2026-11-29-v1",p_evidence:form.evidence
        });
        if(error)throw error;
      }else if(module==="employers"){
        const {data:{user}}=await supabase.auth.getUser();
        const {error}=await supabase.from("employers").insert({
          company_name:form.company_name,industry:form.industry||null,website:form.website||null,
          company_email:form.company_email||null,company_phone:form.company_phone||null,
          contact_name:form.contact_name||null,contact_title:form.contact_title||null,
          status:"prospect",created_by:user?.id
        });
        if(error)throw error;
      }else if(module==="vacancies"){
        if(!form.employer_id)throw new Error("Choose an employer for this vacancy.");
        const {data:{user}}=await supabase.auth.getUser();
        const {error}=await supabase.from("vacancies").insert({
          employer_id:form.employer_id,title:form.title,description:form.description,
          location:form.location||null,employment_type:form.employment_type||"full_time",
          workplace_type:form.workplace_type||"onsite",
          experience_min:form.experience_min?Number(form.experience_min):null,
          experience_max:form.experience_max?Number(form.experience_max):null,
          openings:form.openings?Number(form.openings):1,status:"draft",created_by:user?.id
        });
        if(error)throw error;
      }else if(module==="interviews"){
        if(!form.submission_id||!form.scheduled_at)throw new Error("Select an application and interview date/time.");
        const {data:{user}}=await supabase.auth.getUser();
        const {error}=await supabase.from("interviews").insert({submission_id:form.submission_id,scheduled_at:new Date(form.scheduled_at).toISOString(),timezone:"Asia/Kolkata",mode:form.mode||"video",location_or_link:form.location_or_link||null,interviewer:form.interviewer||null,status:"scheduled",feedback:form.feedback||null,created_by:user?.id});
        if(error)throw error;
      }else if(module==="placements"){
        if(!form.submission_id)throw new Error("Select the successful candidate application.");
        const {data:{user}}=await supabase.auth.getUser();
        const {error}=await supabase.from("placements").insert({submission_id:form.submission_id,joining_date:form.joining_date||null,agreed_fee:Number(form.agreed_fee||0),currency:form.currency||"INR",guarantee_days:Number(form.guarantee_days||0),status:form.status||"offered",notes:form.notes||null,created_by:user?.id});
        if(error)throw error;
      }else if(module==="invoices"){
        if(!form.employer_id||!form.invoice_number||!form.due_date)throw new Error("Employer, invoice number and due date are required.");
        const {data:{user}}=await supabase.auth.getUser();
        const subtotal=Number(form.subtotal||0),tax=Number(form.tax_amount||0);
        if(subtotal<0||tax<0)throw new Error("Invoice amounts cannot be negative.");
        const {error}=await supabase.from("invoices").insert({employer_id:form.employer_id,placement_id:form.placement_id||null,invoice_number:form.invoice_number,issue_date:form.issue_date||new Date().toISOString().slice(0,10),due_date:form.due_date,currency:form.currency||"INR",subtotal,tax_amount:tax,total:subtotal+tax,status:"draft",notes:form.notes||null,created_by:user?.id});
        if(error)throw error;
      }
      setShow(false);setForm({});await load();
    }catch(err){setError(err instanceof Error?err.message:"Could not save the record.");}
    finally{setBusy(false);}
  }

  const field=(key:string,label:string,type="text",required=false,placeholder="")=><label key={key} style={{display:"grid",gap:6,fontSize:12,color:"#485568",marginBottom:14}}>{label}<input required={required} type={type} placeholder={placeholder} value={form[key]??""} onChange={e=>setForm(v=>({...v,[key]:e.target.value}))} style={inputStyle}/></label>;
  async function changeStatus(row:Row,value:string){setBusy(true);setError("");try{const {error}=await supabase.from(item.table as any).update({status:value,updated_at:new Date().toISOString()}).eq("id",row.id);if(error)throw error;await load();}catch(err){setError(err instanceof Error?err.message:"Could not update status.");}finally{setBusy(false)}}


  return <main style={{minHeight:"100vh",background:"#f4f5f7",fontFamily:"Arial,sans-serif",color:"#17243a"}}>
    <header style={{background:"#101d32",color:"#fff",padding:"20px 5%",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div><b style={{letterSpacing:2}}>HUMANLINK</b><div style={{fontSize:10,letterSpacing:3,color:"#d5bd87",marginTop:5}}>TALENT SOLUTIONS · CRM</div></div>
      <Link href="/app" style={{color:"#d5bd87",fontSize:13}}>← Overview</Link>
    </header>
    <section style={{padding:"34px 5%",maxWidth:1400,margin:"auto"}}>
      <p style={{fontSize:11,letterSpacing:2,color:"#a48751",fontWeight:700}}>RECRUITMENT WORKSPACE</p>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap"}}>
        <h1 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:36,margin:"8px 0 20px"}}>{item.title}</h1>
        {canAdd&&<button onClick={()=>{setError("");setForm({});setShow(true)}} style={primaryButton}>+ Add {module==="candidates"?"candidate":module==="employers"?"employer":module==="vacancies"?"vacancy":module==="interviews"?"interview":module==="placements"?"placement":"invoice"}</button>}
      </div>
      <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
        <input placeholder={"Search "+item.title.toLowerCase()+"…"} value={search} onChange={e=>setSearch(e.target.value)} style={{...inputStyle,maxWidth:360}}/>
        <button onClick={()=>void load()} style={secondaryButton}>Refresh</button>
      </div>
      {error&&<div role="alert" style={{background:"#fff1f0",color:"#9c2f25",padding:14,borderRadius:8,marginBottom:16,fontSize:13}}>{error}</div>}
      <div style={{background:"#fff",border:"1px solid #e3e7ec",borderRadius:12,overflowX:"auto"}}>
        {loading?<p style={{padding:24,color:"#687386"}}>Loading records…</p>:<table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
          <thead><tr>{item.labels.map(label=><th key={label} style={thStyle}>{label}</th>)}</tr></thead>
          <tbody>{filtered.map((row,i)=><tr key={row.id ?? i}>{item.columns.map(key=><td key={key} style={tdStyle}>{key==="status"&&["interviews","placements","invoices"].includes(module)?<select aria-label={"Update status for "+row.id} disabled={busy} value={row.status} onChange={e=>void changeStatus(row,e.target.value)} style={{...inputStyle,minWidth:130,padding:7}}>{(module==="interviews"?["scheduled","completed","cancelled","rescheduled","no_show"]:module==="placements"?["offered","accepted","joined","replaced","cancelled"]:["draft","sent","part_paid","paid","overdue","cancelled"]).map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select>:key==="total"||key==="agreed_fee"?Number(row[key]??0).toLocaleString("en-IN",{style:"currency",currency:row.currency||"INR"}):String(row[key]??"—")}</td>)}</tr>)}</tbody>
        </table>}
        {!loading&&filtered.length===0&&<p style={{padding:24,color:"#687386",fontSize:13}}>No records found. Add your first verified record to begin.</p>}
      </div>
      {module==="candidates"&&<p style={{fontSize:12,color:"#687386",lineHeight:1.7,marginTop:16}}>Only add a candidate after receiving their permission to process their information for recruitment. Employer-specific permission is a separate step and is required before any profile is submitted to a client. Do not import or share scraped job-portal data.</p>}
      {module==="vacancies"&&<p style={{fontSize:12,color:"#687386",lineHeight:1.7,marginTop:16}}>New vacancies are saved as drafts. Only verified employer vacancies should be published publicly.</p>}
      {["interviews","placements","invoices"].includes(module)&&<p style={{fontSize:12,color:"#687386",lineHeight:1.7,marginTop:16}}>Operational records are restricted by staff role. Record only candidate introductions supported by active, employer-specific consent. Invoice creation stores amounts for accounting; it does not collect payments or generate a tax-compliant invoice PDF.</p>}
    </section>
    {show&&<div style={{position:"fixed",inset:0,background:"#081526aa",display:"grid",placeItems:"center",padding:16,zIndex:20}}>
      <form onSubmit={submit} style={{background:"#fff",padding:28,borderRadius:14,width:"100%",maxWidth:560,maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><h2 style={{fontFamily:"Georgia,serif",fontWeight:400}}>{item.title==="Candidates"?"Register candidate":item.title==="Employers"?"Add employer":"Create vacancy draft"}</h2><button type="button" onClick={()=>setShow(false)} style={secondaryButton}>Close</button></div>
        {module==="candidates"&&<>
          {field("full_name","Candidate full name","text",true)}{field("email","Email","email")}{field("phone","Phone")}{field("city","City")}
          {field("desired_roles","Desired roles (comma-separated)")}{field("skills","Skills (comma-separated)")}{field("qualification","Highest qualification")}{field("experience_years","Experience in years","number")}
          {field("source","Source (direct / referral / inbound)")}
          <label style={{display:"flex",gap:10,alignItems:"flex-start",fontSize:12,lineHeight:1.6,margin:"10px 0"}}><input type="checkbox" checked={form.confirmed==="yes"} onChange={e=>setForm(v=>({...v,confirmed:e.target.checked?"yes":"no"}))}/> I confirm the candidate has been informed about the recruitment purpose and has affirmatively agreed to this processing.</label>
          {field("evidence","Consent evidence (method, date and reference)","text",true,"e.g. Candidate-submitted form, 29 Nov 2026, consent notice v1")}
        </>}
        {module==="employers"&&<>
          {field("company_name","Legal company name","text",true)}{field("industry","Industry")}{field("website","Company website","url")}{field("contact_name","Hiring contact")}{field("contact_title","Contact title")}{field("company_email","Business email","email")}{field("company_phone","Business phone")}
        </>}
        {module==="vacancies"&&<>
          <label style={{display:"grid",gap:6,fontSize:12,marginBottom:14}}>Employer<select required value={form.employer_id??""} onChange={e=>setForm(v=>({...v,employer_id:e.target.value}))} style={inputStyle}><option value="">Choose employer</option>{employers.map(e=><option key={e.id} value={e.id}>{e.company_name} · {e.status}</option>)}</select></label>
          {field("title","Job title","text",true)}{field("description","Job description","text",true)}{field("location","Location")}
          <label style={{display:"grid",gap:6,fontSize:12,marginBottom:14}}>Employment type<select value={form.employment_type??"full_time"} onChange={e=>setForm(v=>({...v,employment_type:e.target.value}))} style={inputStyle}><option value="full_time">Full time</option><option value="part_time">Part time</option><option value="contract">Contract</option><option value="temporary">Temporary</option><option value="internship">Internship</option></select></label>
          <label style={{display:"grid",gap:6,fontSize:12,marginBottom:14}}>Workplace type<select value={form.workplace_type??"onsite"} onChange={e=>setForm(v=>({...v,workplace_type:e.target.value}))} style={inputStyle}><option value="onsite">On-site</option><option value="hybrid">Hybrid</option><option value="remote">Remote</option></select></label>
          {field("experience_min","Minimum experience (years)","number")}{field("experience_max","Maximum experience (years)","number")}{field("openings","Number of openings","number")}
        </>}
        {["interviews","placements"].includes(module)&&<label style={{display:"grid",gap:6,fontSize:12,marginBottom:14}}>Candidate application<select required value={form.submission_id??""} onChange={e=>setForm(v=>({...v,submission_id:e.target.value}))} style={inputStyle}><option value="">Choose application</option>{submissions.map(s=><option key={s.id} value={s.id}>{s.id.slice(0,8)} · {s.status} · vacancy {s.vacancy_id.slice(0,8)}</option>)}</select></label>}
        {module==="interviews"&&<>{field("scheduled_at","Interview date and time","datetime-local",true)}<label style={{display:"grid",gap:6,fontSize:12,marginBottom:14}}>Mode<select value={form.mode??"video"} onChange={e=>setForm(v=>({...v,mode:e.target.value}))} style={inputStyle}><option value="video">Video</option><option value="phone">Phone</option><option value="onsite">On-site</option></select></label>{field("location_or_link","Meeting link / venue")}{field("interviewer","Interviewer")}{field("feedback","Notes")}</>}
        {module==="placements"&&<>{field("joining_date","Joining date","date")}{field("agreed_fee","Agreed recruitment fee (INR)","number")}{field("guarantee_days","Guarantee period (days)","number")}<label style={{display:"grid",gap:6,fontSize:12,marginBottom:14}}>Stage<select value={form.status??"offered"} onChange={e=>setForm(v=>({...v,status:e.target.value}))} style={inputStyle}><option value="offered">Offered</option><option value="accepted">Accepted</option><option value="joined">Joined</option><option value="cancelled">Cancelled</option></select></label>{field("notes","Notes")}</>}
        {module==="invoices"&&<>{field("invoice_number","Invoice number","text",true)}<label style={{display:"grid",gap:6,fontSize:12,marginBottom:14}}>Employer<select required value={form.employer_id??""} onChange={e=>setForm(v=>({...v,employer_id:e.target.value}))} style={inputStyle}><option value="">Choose employer</option>{employers.map(e=><option key={e.id} value={e.id}>{e.company_name}</option>)}</select></label><label style={{display:"grid",gap:6,fontSize:12,marginBottom:14}}>Placement (optional)<select value={form.placement_id??""} onChange={e=>setForm(v=>({...v,placement_id:e.target.value}))} style={inputStyle}><option value="">Not linked</option>{placements.map(p=><option key={p.id} value={p.id}>{p.id.slice(0,8)} · {p.status}</option>)}</select></label>{field("issue_date","Issue date","date")}{field("due_date","Due date","date",true)}{field("subtotal","Subtotal (before tax)","number",true)}{field("tax_amount","Tax amount","number")}{field("currency","Currency (INR / USD)")}{field("notes","Notes")}</>}
        <button disabled={busy} style={{...primaryButton,width:"100%",marginTop:12,opacity:busy ? 0.6 : 1}}>{busy?"Saving…":"Save record"}</button>
      </form>
    </div>}
  </main>;
}

const inputStyle:React.CSSProperties={width:"100%",padding:"11px 12px",border:"1px solid #d7dce3",borderRadius:7,fontSize:13,boxSizing:"border-box"};
const primaryButton:React.CSSProperties={background:"#b9975b",color:"#111f33",border:0,borderRadius:7,padding:"11px 16px",fontWeight:700,cursor:"pointer"};
const secondaryButton:React.CSSProperties={background:"#fff",color:"#17243a",border:"1px solid #d7dce3",borderRadius:7,padding:"10px 13px",cursor:"pointer"};
const thStyle:React.CSSProperties={textAlign:"left",padding:14,fontSize:10,letterSpacing:1,color:"#778295",borderBottom:"1px solid #e8ebef",whiteSpace:"nowrap"};
const tdStyle:React.CSSProperties={padding:14,borderBottom:"1px solid #eef0f3",whiteSpace:"nowrap"};
