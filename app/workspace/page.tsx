"use client";

import { useMemo, useState } from "react";
import {
  LayoutDashboard, Users, BriefcaseBusiness, Building2, Send, CalendarDays,
  BadgeCheck, ReceiptText, ChartNoAxesCombined, Search, Plus, Bell, ArrowUpRight,
  Menu, X, Download
} from "lucide-react";

type Section = "Overview" | "Candidates" | "Vacancies" | "Employers" | "Submissions" | "Interviews" | "Placements" | "Invoices" | "Reports";
type RecordRow = Record<string, string>;

const nav: { label: Section; icon: any }[] = [
  { label: "Overview", icon: LayoutDashboard }, { label: "Candidates", icon: Users },
  { label: "Vacancies", icon: BriefcaseBusiness }, { label: "Employers", icon: Building2 },
  { label: "Submissions", icon: Send }, { label: "Interviews", icon: CalendarDays },
  { label: "Placements", icon: BadgeCheck }, { label: "Invoices", icon: ReceiptText },
  { label: "Reports", icon: ChartNoAxesCombined }
];

const initial: Record<Section, RecordRow[]> = {
  Overview: [],
  Candidates: [
    { name: "Aarav Sharma", role: "Senior QA Engineer", experience: "5 years", location: "Hyderabad", status: "Screened" },
    { name: "Meera Reddy", role: "Customer Support Associate", experience: "2 years", location: "Bengaluru", status: "New" },
    { name: "Rahul Kumar", role: "Java Developer", experience: "4 years", location: "Pune", status: "Interview" }
  ],
  Vacancies: [
    { title: "Java Developer", employer: "Northstar Systems", location: "Hyderabad", experience: "4–6 years", openings: "3", status: "Open" },
    { title: "Customer Support Associate", employer: "ClearPath Services", location: "Bengaluru", experience: "0–2 years", openings: "12", status: "Open" },
    { title: "Medical Billing Executive", employer: "Asterline Health", location: "Hyderabad", experience: "1–3 years", openings: "5", status: "On hold" }
  ],
  Employers: [
    { company: "Northstar Systems", contact: "Hiring Desk", industry: "IT", location: "Hyderabad", status: "Active" },
    { company: "ClearPath Services", contact: "Talent Team", industry: "BPO", location: "Bengaluru", status: "Prospect" },
    { company: "Asterline Health", contact: "HR Operations", industry: "Healthcare", location: "Hyderabad", status: "Active" }
  ],
  Submissions: [
    { candidate: "Aarav Sharma", vacancy: "Senior QA Engineer", employer: "Northstar Systems", permission: "Recorded", submitted: "26 Nov 2026", status: "Client review" },
    { candidate: "Meera Reddy", vacancy: "Customer Support Associate", employer: "ClearPath Services", permission: "Recorded", submitted: "25 Nov 2026", status: "Interview" }
  ],
  Interviews: [
    { candidate: "Meera Reddy", vacancy: "Customer Support Associate", employer: "ClearPath Services", date: "30 Nov 2026 · 11:00", mode: "Video", status: "Scheduled" },
    { candidate: "Aarav Sharma", vacancy: "Senior QA Engineer", employer: "Northstar Systems", date: "01 Dec 2026 · 15:00", mode: "On-site", status: "To confirm" }
  ],
  Placements: [
    { candidate: "Demo candidate", employer: "Demo employer", role: "Operations Associate", joining: "15 Nov 2026", fee: "₹35,000", status: "Joined" }
  ],
  Invoices: [
    { number: "HLTS-2026-001", employer: "Demo employer", issue: "18 Nov 2026", due: "02 Dec 2026", amount: "₹35,000", status: "Draft" }
  ],
  Reports: []
};

const columns: Partial<Record<Section, [string, string][]>> = {
  Candidates: [["name","Candidate"],["role","Target role"],["experience","Experience"],["location","Location"],["status","Status"]],
  Vacancies: [["title","Role"],["employer","Employer"],["location","Location"],["experience","Experience"],["openings","Openings"],["status","Status"]],
  Employers: [["company","Employer"],["contact","Contact"],["industry","Industry"],["location","Location"],["status","Status"]],
  Submissions: [["candidate","Candidate"],["vacancy","Vacancy"],["employer","Employer"],["permission","Permission"],["submitted","Submitted"],["status","Status"]],
  Interviews: [["candidate","Candidate"],["vacancy","Vacancy"],["employer","Employer"],["date","Schedule"],["mode","Mode"],["status","Status"]],
  Placements: [["candidate","Candidate"],["employer","Employer"],["role","Role"],["joining","Joining"],["fee","Fee"],["status","Status"]],
  Invoices: [["number","Invoice"],["employer","Employer"],["issue","Issued"],["due","Due date"],["amount","Amount"],["status","Status"]]
};

const fields: Partial<Record<Section, {key:string; label:string; placeholder:string}[]>> = {
  Candidates: [{key:"name",label:"Candidate name",placeholder:"Full name"},{key:"role",label:"Target role",placeholder:"Job title"},{key:"experience",label:"Experience",placeholder:"e.g. 3 years"},{key:"location",label:"Location",placeholder:"City"}],
  Vacancies: [{key:"title",label:"Job title",placeholder:"Role title"},{key:"employer",label:"Employer",placeholder:"Verified client name"},{key:"location",label:"Location",placeholder:"City / remote"},{key:"experience",label:"Experience",placeholder:"e.g. 2–4 years"},{key:"openings",label:"Openings",placeholder:"Number"}],
  Employers: [{key:"company",label:"Company name",placeholder:"Legal employer name"},{key:"contact",label:"Contact person",placeholder:"Hiring contact"},{key:"industry",label:"Industry",placeholder:"Industry"},{key:"location",label:"Location",placeholder:"City"}]
};

export default function WorkspacePage() {
  const [section,setSection]=useState<Section>("Overview");
  const [data,setData]=useState(initial);
  const [query,setQuery]=useState("");
  const [showForm,setShowForm]=useState(false);
  const [form,setForm]=useState<Record<string,string>>({});
  const [mobileNav,setMobileNav]=useState(false);

  const rows = data[section] ?? [];
  const visible = useMemo(()=>rows.filter(row=>Object.values(row).join(" ").toLowerCase().includes(query.toLowerCase())),[rows,query]);
  const addable = !!fields[section];

  function addRecord(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const required=(fields[section]??[]).every(f=>(form[f.key]??"").trim());
    if(!required) return;
    setData(prev=>({...prev,[section]:[{...form,status:"New"},...prev[section]]}));
    setForm({});setShowForm(false);
  }

  function exportCsv() {
    const cols=columns[section]??[];
    const csv=[cols.map(c=>c[1]).join(","),...visible.map(row=>cols.map(c=>JSON.stringify(row[c[0]]??"")).join(","))].join("\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`humanlink-${section.toLowerCase()}.csv`;a.click();URL.revokeObjectURL(url);
  }

  return <main className="crm min-h-screen">
    <aside className={mobileNav?"open":""}>
      <div className="brand inverse"><b>H</b><span>HUMANLINK<small>TALENT SOLUTIONS</small></span></div>
      <label>WORKSPACE</label>
      {nav.map(({label,icon:Icon})=><button key={label} className={section===label?"selected":""} onClick={()=>{setSection(label);setQuery("");setMobileNav(false)}}><Icon size={16}/>{label}</button>)}
      <div className="sidebottom"><label>ACCOUNT</label><div className="user"><b>SC</b><span>Founder workspace<small>Owner · Demo mode</small></span></div></div>
    </aside>
    <section className="workspace">
      <header>
        <div><button className="back" onClick={()=>location.href="/"}>← Public website</button><h1>{section}</h1><p>HumanLink Talent Solutions · Recruitment workspace</p></div>
        <div className="head-actions"><button className="mobile-menu" onClick={()=>setMobileNav(!mobileNav)}>{mobileNav?<X/>:<Menu/>}</button><Bell size={18}/></div>
      </header>
      <div className="notice"><b>DEMO WORKSPACE</b> All records are fictional, stored only in this browser session and reset on refresh. Do not enter real candidate personal information.</div>
      {section==="Overview" ? <>
        <div className="metrics">
          {[[BriefcaseBusiness,"Open vacancies","08"],[Users,"Candidate profiles","24"],[Building2,"Employer accounts","06"],[CalendarDays,"Interviews this week","06"]].map(([Icon,label,value]:any)=><div key={label}><Icon/><span>{label}</span><b>{value}</b><small>Illustrative demo metric</small></div>)}
        </div>
        <div className="overview-grid">
          <div className="panel"><div className="panelhead"><div><h2>Recruitment pipeline</h2><p>Illustrative stage distribution</p></div></div>
            {[["New profiles",24,100],["Screened",16,67],["Permission recorded",10,42],["Client interviews",6,25],["Offers / placements",3,13]].map(([label,count,width]:any)=><div className="progress-row" key={label}><div><span>{label}</span><b>{count}</b></div><i><span style={{width:width+"%"}}/></i></div>)}
          </div>
          <div className="panel"><div className="panelhead"><div><h2>Quick actions</h2><p>Move work forward</p></div></div>
            {(["Candidates","Vacancies","Employers","Interviews"] as Section[]).map((s)=><button className="quick-action" key={s} onClick={()=>setSection(s)}><span>{s}</span><ArrowUpRight size={15}/></button>)}
          </div>
        </div>
        <div className="panel"><div className="panelhead"><div><h2>Recent activity</h2><p>Example activity feed</p></div></div><div className="activity"><b>Candidate permission recorded</b><span>Role-specific consent · Demo entry · Today</span></div><div className="activity"><b>Interview scheduled</b><span>Customer Support Associate · 30 Nov 2026</span></div><div className="activity"><b>New employer enquiry</b><span>Northstar Systems · Example account</span></div></div>
      </> : section==="Reports" ? <div className="overview-grid">
        <div className="panel"><h2>Hiring funnel</h2><p className="muted">Illustrative sample figures only</p>{[["Sourced",24],["Screened",16],["Permissioned",10],["Submitted",8],["Interviewed",6],["Placed",3]].map(([l,n]:any)=><div className="report-line" key={l}><span>{l}</span><b>{n}</b></div>)}</div>
        <div className="panel"><h2>Operational checks</h2><p className="muted">Controls to complete before launch</p>{["Client verification checklist","Candidate-specific sharing permission","Interview outcome capture","Invoice and tax review","Retention and deletion review"].map(x=><div className="report-line" key={x}><span>{x}</span><span className="pill">Pending setup</span></div>)}</div>
      </div> : <div className="panel">
        <div className="panelhead"><div><h2>{section} directory</h2><p>{section==="Candidates"?"Use only candidate records collected with appropriate permission.":section==="Submissions"?"A profile must not be submitted until role- and employer-specific permission is recorded.":`Manage ${section.toLowerCase()} in the recruitment pipeline.`}</p></div>
          <div className="panel-buttons"><button onClick={exportCsv}><Download size={14}/> Export CSV</button>{addable&&<button className="primary" onClick={()=>setShowForm(true)}><Plus size={14}/> Add {section==="Candidates"?"candidate":section==="Vacancies"?"vacancy":"employer"}</button>}</div>
        </div>
        <div className="toolbar"><div className="search"><Search size={15}/><input placeholder={`Search ${section.toLowerCase()}…`} value={query} onChange={e=>setQuery(e.target.value)}/></div></div>
        <div className="tablewrap"><table><thead><tr>{(columns[section]??[]).map(([key,label])=><th key={key}>{label.toUpperCase()}</th>)}</tr></thead><tbody>{visible.map((row,i)=><tr key={i}>{(columns[section]??[]).map(([key])=><td key={key}>{key==="status"?<span className="pill">{row[key]}</span>:row[key]??"—"}</td>)}</tr>)}</tbody></table>{visible.length===0&&<p className="muted">No records found in this demo workspace.</p>}</div>
      </div>}
      <footer>HumanLink Talent Solutions · Demo interface only · Database and authentication are not connected</footer>
    </section>
    {showForm&&<div className="shade"><form onSubmit={addRecord}><button type="button" className="x" onClick={()=>setShowForm(false)}>×</button><div className="eyebrow">DEMO ENTRY</div><h2>Add {section==="Candidates"?"candidate":section==="Vacancies"?"vacancy":"employer"}</h2><p>This temporary entry is not saved to a database.</p>{(fields[section]??[]).map(f=><label key={f.key}>{f.label}<input required placeholder={f.placeholder} value={form[f.key]??""} onChange={e=>setForm(v=>({...v,[f.key]:e.target.value}))}/></label>)}<button className="goldbtn">Add demo record</button></form></div>}
  </main>;
}
