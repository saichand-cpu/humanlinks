"use client";
import { FormEvent, useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function UpdatePasswordPage() {
  const [password,setPassword]=useState(""); const [confirm,setConfirm]=useState("");
  const [message,setMessage]=useState("Verifying your secure reset session…");
  const [ready,setReady]=useState(false); const [busy,setBusy]=useState(false);
  useEffect(() => {
    const supabase=createClient();
    let active=true;
    supabase.auth.getUser().then(({data,error}) => {
      if(!active) return;
      if(error || !data.user) setMessage("This reset link is invalid or expired. Request a new password reset email.");
      else { setReady(true); setMessage(""); }
    });
    return () => { active=false; };
  }, []);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(password.length<8) {setMessage("Use at least 8 characters."); return;}
    if(password!==confirm) {setMessage("The passwords do not match."); return;}
    setBusy(true);setMessage("");
    try {
      const supabase=createClient(); const {error}=await supabase.auth.updateUser({password});
      if(error) throw error;
      setMessage("Password updated. You can now sign in to your owner dashboard.");
      setTimeout(()=>window.location.assign("/app"),1200);
    } catch(err) {setMessage(err instanceof Error?err.message:"Unable to update password.");}
    finally {setBusy(false);}
  }
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#101d32"}}><form onSubmit={submit} style={{width:"100%",maxWidth:430,background:"#fff",padding:34,borderRadius:12}}><p style={{letterSpacing:3,color:"#9a7b3e",fontSize:12}}>HUMANLINK TALENT SOLUTIONS</p><h1>Choose a new password</h1><p style={{color:"#667085"}}>Set a secure password for your staff account.</p><label>New password</label><input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} style={{display:"block",width:"100%",padding:12,margin:"8px 0 18px",border:"1px solid #ccd1d8",borderRadius:5}}/><label>Confirm new password</label><input required minLength={8} type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} style={{display:"block",width:"100%",padding:12,margin:"8px 0 18px",border:"1px solid #ccd1d8",borderRadius:5}}/><button disabled={!ready||busy} style={{width:"100%",padding:13,background:"#101d32",color:"#fff",border:0,borderRadius:5}}>{busy?"Updating…":"Update password"}</button>{message&&<p role="status" style={{marginTop:16,fontSize:13,color:"#475467"}}>{message}</p>}</form></main>;
}
