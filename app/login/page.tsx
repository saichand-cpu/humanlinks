"use client";
import { FormEvent, useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function signIn(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setMessage("");
    try { const supabase=createClient(); const {error}=await supabase.auth.signInWithPassword({email,password});
      if(error) throw error; window.location.assign("/app");
    } catch(err) {setMessage(err instanceof Error?err.message:"Unable to sign in.");}
    finally {setBusy(false);}
  }
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#101d32"}}><form onSubmit={signIn} style={{width:"100%",maxWidth:420,background:"#fff",padding:34,borderRadius:12}}><p style={{letterSpacing:3,color:"#9a7b3e",fontSize:12}}>HUMANLINK TALENT SOLUTIONS</p><h1>Staff sign in</h1><p style={{color:"#667085"}}>Authorised team members only. Staff accounts are invitation-only.</p><label>Email address</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} style={{display:"block",width:"100%",padding:12,margin:"8px 0 18px",border:"1px solid #ccd1d8",borderRadius:5}}/><label>Password</label><input required type="password" value={password} onChange={e=>setPassword(e.target.value)} style={{display:"block",width:"100%",padding:12,margin:"8px 0 10px",border:"1px solid #ccd1d8",borderRadius:5}}/><div style={{textAlign:"right",marginBottom:18}}><a href="/forgot-password" style={{fontSize:13,color:"#9a7b3e"}}>Forgot password?</a></div><button disabled={busy} style={{width:"100%",padding:13,background:"#101d32",color:"#fff",border:0,borderRadius:5}}>{busy?"Signing in…":"Sign in"}</button>{message&&<p role="alert" style={{marginTop:16,fontSize:13,color:"#a23b32"}}>{message}</p>}<p style={{marginTop:22,fontSize:12,color:"#7b8492"}}>No public staff registration. Ask the business owner for an invitation.</p><a href="/" style={{fontSize:13}}>← Back to website</a></form></main>;
}
