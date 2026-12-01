"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type ChatMessage = { role: "user" | "assistant"; content: string };

const starters = [
  "I am looking for a job",
  "How do employers register?",
  "How does candidate verification work?",
  "How do I apply for a job?",
];

export default function HumiWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Hello! I’m Humi AI, your HumanLink assistant. Ask me about jobs, candidate accounts, employers, applications or recruitment support." },
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, open]);

  async function send(text: string) {
    const value = text.trim();
    if (!value || busy) return;
    const next = [...messages, { role: "user" as const, content: value }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/humi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-12) }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Humi AI is temporarily unavailable.");
      }
      if (!response.body) throw new Error("No response stream received.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      while (true) {
        const { value: chunk, done } = await reader.read();
        if (done) break;
        answer += decoder.decode(chunk, { stream: true });
        setMessages([...next, { role: "assistant", content: answer }]);
      }
      answer += decoder.decode();
      setMessages([...next, { role: "assistant", content: answer || "I’m sorry, I couldn’t prepare an answer. Please try again." }]);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong.";
      setError(message);
      setMessages(next);
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  return (
    <div style={{ position: "fixed", right: 22, bottom: 22, zIndex: 1000, fontFamily: "Arial,sans-serif" }}>
      {open && (
        <section aria-label="Humi AI chat" style={{ width: "min(390px, calc(100vw - 32px))", height: "min(590px, calc(100vh - 110px))", marginBottom: 12, background: "#fff", border: "1px solid #e6e3dc", borderRadius: 18, boxShadow: "0 18px 60px #101e3230", display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <header style={{ padding: "17px 18px", background: "#101e32", color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div><strong style={{ letterSpacing: 1 }}>HUMI AI</strong><div style={{ fontSize: 11, color: "#d7c49b", marginTop: 4 }}>HumanLink Talent Solutions</div></div>
            <button onClick={() => setOpen(false)} aria-label="Close Humi AI" style={{ background: "transparent", border: 0, color: "#fff", fontSize: 23, cursor: "pointer" }}>×</button>
          </header>
          <div style={{ flex: 1, overflowY: "auto", padding: 15, background: "#fbfaf7" }}>
            {messages.map((message, index) => (
              <div key={index} style={{ display: "flex", justifyContent: message.role === "user" ? "flex-end" : "flex-start", marginBottom: 12 }}>
                <div style={{ maxWidth: "88%", padding: "11px 13px", borderRadius: 14, background: message.role === "user" ? "#101e32" : "#fff", color: message.role === "user" ? "#fff" : "#243247", border: message.role === "assistant" ? "1px solid #ece8df" : "none", fontSize: 13, lineHeight: 1.65, whiteSpace: "pre-wrap" }}>
                  {message.content || (busy && index === messages.length - 1 ? "Humi is thinking…" : "")}
                </div>
              </div>
            ))}
            <div ref={endRef} />
            {messages.length === 1 && <div style={{ display: "grid", gap: 7, marginTop: 12 }}>{starters.map((item) => <button key={item} onClick={() => void send(item)} style={{ textAlign: "left", background: "#fff", border: "1px solid #e7e1d5", borderRadius: 10, padding: "10px 12px", color: "#334155", cursor: "pointer", fontSize: 12 }}>{item} →</button>)}</div>}
          </div>
          {error && <p role="alert" style={{ color: "#a33", fontSize: 11, padding: "0 14px" }}>{error}</p>}
          <form onSubmit={submit} style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid #eee" }}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask Humi anything…" aria-label="Message Humi AI" maxLength={4000} style={{ flex: 1, minWidth: 0, border: "1px solid #ddd8ce", borderRadius: 10, padding: "12px", outlineColor: "#c8a96a", fontSize: 13 }} />
            <button disabled={busy || !input.trim()} type="submit" style={{ border: 0, borderRadius: 10, padding: "0 15px", background: busy || !input.trim() ? "#c9c9c9" : "#c8a96a", color: "#101e32", fontWeight: 700, cursor: busy ? "wait" : "pointer" }}>Send</button>
          </form>
          <div style={{ padding: "0 14px 10px", color: "#8b929c", fontSize: 10 }}>AI responses may be inaccurate. Do not share passwords or OTPs.</div>
        </section>
      )}
      <button onClick={() => setOpen(!open)} aria-label={open ? "Close Humi AI" : "Open Humi AI"} style={{ float: "right", border: "2px solid #e4d2ad", borderRadius: 999, background: "#101e32", color: "#f4d99f", padding: "14px 19px", boxShadow: "0 8px 28px #101e3240", cursor: "pointer", fontWeight: 700, letterSpacing: .4 }}>
        {open ? "Close" : "✦ Ask Humi AI"}
      </button>
    </div>
  );
}
