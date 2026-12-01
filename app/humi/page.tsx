import Link from "next/link";

export default function HumiPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#f8f7f3", color: "#17263b", fontFamily: "Arial,sans-serif" }}>
      <nav style={{ padding: "22px 7%", background: "#101e32", color: "#fff" }}><Link href="/" style={{ color: "#fff", textDecoration: "none", letterSpacing: 2, fontWeight: 700 }}>HUMANLINK <span style={{ color: "#c8a96a" }}>TALENT SOLUTIONS</span></Link></nav>
      <section style={{ maxWidth: 850, margin: "auto", padding: "75px 24px" }}>
        <p style={{ color: "#a98d58", letterSpacing: 3, fontSize: 11, fontWeight: 700 }}>YOUR ONE-STOP ASSISTANT</p>
        <h1 style={{ fontFamily: "Georgia,serif", fontSize: "clamp(40px,7vw,64px)", fontWeight: 400, margin: "12px 0" }}>Meet Humi AI.</h1>
        <p style={{ color: "#687587", lineHeight: 1.9, maxWidth: 650 }}>One place to ask questions about jobs, candidate accounts, employers, applications and recruitment support. Open the assistant in the bottom-right corner to start a conversation.</p>
        <div style={{ marginTop: 34, padding: 24, background: "#fff", border: "1px solid #e8e3d9", borderRadius: 16 }}>
          <h2 style={{ fontFamily: "Georgia,serif", fontWeight: 400 }}>What Humi is being built to help with</h2>
          <ul style={{ color: "#687587", lineHeight: 2 }}>
            <li>Candidate and employer onboarding guidance</li><li>Job discovery and application support</li><li>Recruitment process and document guidance</li><li>Interview, placement and invoice workflow assistance for authorised staff</li><li>Notifications and approved follow-ups</li>
          </ul>
          <p style={{ color: "#8b929c", fontSize: 12 }}>Secure account-connected actions and automated workflows will be enabled in later stages after role permissions and audit controls are connected.</p>
        </div>
      </section>
    </main>
  );
}
