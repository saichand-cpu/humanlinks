"use client";
import { FormEvent, useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState("lakavathsaichand@gmail.com");
  const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const supabase=createClient();
      const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo: window.location.origin + "/auth/callback?next=/update-password"});
      if(error) throw error;
      setMessage("If this email belongs to an account, a password reset link has been sent. Check your inbox and spam folder.");
    } catch(err) { setMessage(err instanceof Error?err.message:"Unable to send reset email."); }
    finally { setBusy(false); }
  }
  return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#101d32"}}><form onSubmit={submit} style={{width:"100%",maxWidth:430,background:"#fff",padding:34,borderRadius:12}}><p style={{letterSpacing:3,color:"#9a7b3e",fontSize:12}}>HUMANLINK TALENT SOLUTIONS</p><h1>Reset your password</h1><p style={{color:"#667085"}}>We’ll email you a secure link to choose a new password.</p><label>Email address</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} style={{display:"block",width:"100%",padding:12,margin:"8px 0 18px",border:"1px solid #ccd1d8",borderRadius:5}}/><button disabled={busy} style={{width:"100%",padding:13,background:"#101d32",color:"#fff",border:0,borderRadius:5}}>{busy?"Sending…":"Send reset link"}</button>{message&&<p role="status" style={{marginTop:16,fontSize:13,color:"#475467"}}>{message}</p>}<p><a href="/login" style={{fontSize:13}}>← Back to sign in</a></p></form></main>;
}
