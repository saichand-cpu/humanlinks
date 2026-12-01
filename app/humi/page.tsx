"use client";

import { useState } from "react";
import Link from "next/link";

type Message = { role: "user" | "assistant"; content: string };
const starters = [
  "How do I register as a job seeker?",
  "How can an employer post a vacancy?",
  "How is my CV and personal data protected?",
  "How do I apply for a job and track it?",
];

export default function HumiPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hello! I’m Humi, your HumanLink Talent Solutions assistant. I can help with job seeker accounts, employer onboarding, applications, privacy, and recruitment workflows. What would you like help with?" },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(text = input) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/humi/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(1) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Humi could not respond.");
      setMessages([...next, { role: "assistant", content: data.answer }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to contact Humi AI.");
    } finally {
      setBusy(false);
    }
  }

  return <main style={{ minHeight: "100vh", background: "#f5f3ee", color: "#17263b" }}>
    <header style={{ background: "#101e32", color: "white", padding: "18px max(5%, calc((100% - 1050px)/2))", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <Link href="/" style={{ color: "white", letterSpacing: 2, fontWeight: 700 }}>HUMANLINK <small style={{ display: "block", color: "#c8a96a", letterSpacing: 3, fontSize: 9 }}>TALENT SOLUTIONS</small></Link>
      <Link href="/app" style={{ color: "#e0c58e", fontSize: 12 }}>Back to workspace</Link>
    </header>
    <section style={{ maxWidth: 900, margin: "35px auto", padding: "0 18px" }}>
      <p style={{ color: "#a48751", fontSize: 10, letterSpacing: 2, fontWeight: 700 }}>YOUR RECRUITMENT ASSISTANT</p>
      <h1 style={{ font: "500 42px Georgia,serif", margin: "8px 0" }}>Meet Humi AI</h1>
      <p style={{ color: "#687587", fontSize: 13, lineHeight: 1.8 }}>One place for questions about job seekers, employers, vacancies, applications, and the HumanLink platform.</p>
      <div style={{ background: "white", border: "1px solid #e7e2d8", borderRadius: 12, overflow: "hidden", marginTop: 25, boxShadow: "0 14px 45px #17263b0c" }}>
        <div style={{ background: "#fbfaf7", padding: "16px 20px", borderBottom: "1px solid #eee9df", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#14263e", color: "#d9bd83", display: "grid", placeItems: "center", font: "20px Georgia" }}>H</div>
          <div><b style={{ fontSize: 13 }}>Humi AI</b><div style={{ fontSize: 10, color: "#7b8794", marginTop: 3 }}>HumanLink support assistant</div></div>
          <span style={{ marginLeft: "auto", fontSize: 10, color: "#4b8060" }}>● Secure session</span>
        </div>
        <div aria-live="polite" style={{ minHeight: 360, maxHeight: "55vh", overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 13 }}>
          {messages.map((m, i) => <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%", background: m.role === "user" ? "#14263e" : "#f4f1eb", color: m.role === "user" ? "white" : "#27374b", borderRadius: 12, padding: "13px 15px", fontSize: 13, lineHeight: 1.75, whiteSpace: "pre-wrap" }}>{m.content}</div>)}
          {busy && <div style={{ alignSelf: "flex-start", background: "#f4f1eb", borderRadius: 12, padding: 13, color: "#7b8794", fontSize: 12 }}>Humi is thinking…</div>}
        </div>
        {messages.length <= 1 && <div style={{ padding: "0 20px 16px", display: "flex", gap: 8, flexWrap: "wrap" }}>{starters.map(s => <button key={s} onClick={() => send(s)} style={{ border: "1px solid #e4dfd4", borderRadius: 20, background: "white", color: "#5e6b7b", padding: "8px 11px", fontSize: 10 }}>{s}</button>)}</div>}
        {error && <p role="alert" style={{ color: "#a33c35", padding: "0 20px", fontSize: 12 }}>{error}</p>}
        <form onSubmit={e => { e.preventDefault(); send(); }} style={{ display: "flex", gap: 10, padding: 16, borderTop: "1px solid #eee9df" }}>
          <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask Humi anything about HumanLink…" maxLength={4000} disabled={busy} style={{ flex: 1, minWidth: 0, padding: "13px 14px", border: "1px solid #dedbd3", borderRadius: 7, outlineColor: "#c8a96a", fontSize: 13 }} />
          <button type="submit" disabled={busy || !input.trim()} style={{ border: 0, borderRadius: 7, background: busy || !input.trim() ? "#aab1b9" : "#c8a96a", color: "#14263e", padding: "0 22px", fontWeight: 700 }}>Send</button>
        </form>
      </div>
      <p style={{ color: "#84909d", fontSize: 10, lineHeight: 1.7, marginTop: 14 }}>Humi AI provides guidance and does not currently perform account changes, identity verification, hiring decisions, or external messaging. Never share passwords, OTPs, API keys, or full identity-document numbers in chat.</p>
    </section>
  </main>;
}
