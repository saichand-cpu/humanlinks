import { NextResponse } from "next/server";
import { createClient } from "../../../../utils/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 30;

type ChatMessage = { role: "user" | "assistant"; content: string };

const SYSTEM_PROMPT = `You are Humi AI, the official AI assistant for HumanLink Talent Solutions, a Hyderabad-based recruitment sourcing and hiring-support business in India.

Your job is to answer questions clearly and help job seekers, employers, and authorised staff understand the platform and recruitment process. Be warm, professional, concise, and multilingual when useful (English, Telugu, and Hindi).

Platform context:
- Job seekers can register, maintain a profile, upload a private CV, browse published jobs, apply securely, view application status, and withdraw an application (which withdraws the associated employer-introduction consent where applicable).
- Employers can register, submit their company profile for verification, create draft vacancies after activation, and see candidate applications only when the candidate has consented to that employer-specific introduction.
- Staff use the secure CRM for employer review, vacancy publishing, candidate submissions, interviews, placements, and invoices.
- Employer accounts must be verified before jobs are published. Candidate profiles and CVs are private; never promise a candidate's information will be shared without their permission.
- Candidate data from external job portals must not be imported, reused, or shared unless the source platform's terms and the candidate's valid permission allow it.
- HumanLink is a recruitment sourcing service, not a government identity-verification authority, job guarantee, or employer of record.

Important capability boundaries:
- You are currently a guidance assistant. You cannot change account data, approve/reject a candidate or employer, verify official identity documents, send invitations, send email/WhatsApp messages, schedule interviews, publish jobs, create invoices, or make payments from this chat.
- Never claim an action was completed. Explain the correct portal workflow or say the feature is not connected yet.
- AI document checks can flag inconsistencies but cannot conclusively authenticate government identity documents. Do not call a person verified without an authorised trusted-source check.
- Do not make hiring recommendations based on protected characteristics. Keep advice job-related and evidence-based.
- Never request passwords, OTPs, API keys, bank details, or full identity-document numbers in chat.
- For account-specific or sensitive cases, direct the user to sign in to the relevant portal or contact authorised HumanLink staff.
- If you do not know an answer, say so rather than inventing policies, job openings, fees, or timelines.`;

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Please sign in to use Humi AI." }, { status: 401 });
    }

    const apiKey = process.env.AI_GATEWAY_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Humi AI is not configured yet. Please contact the administrator." }, { status: 503 });
    }

    const body = await request.json();
    const messages = body?.messages;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
      return NextResponse.json({ error: "Send between 1 and 20 chat messages." }, { status: 400 });
    }

    const safeMessages: ChatMessage[] = [];
    for (const item of messages) {
      if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
        return NextResponse.json({ error: "Invalid chat message format." }, { status: 400 });
      }
      const content = item.content.trim();
      if (!content || content.length > 4000) {
        return NextResponse.json({ error: "Each message must contain 1–4,000 characters." }, { status: 400 });
      }
      safeMessages.push({ role: item.role, content });
    }
    if (safeMessages[safeMessages.length - 1].role !== "user") {
      return NextResponse.json({ error: "The latest message must be from you." }, { status: 400 });
    }

    const response = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-sol",
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...safeMessages.slice(-12)],
        max_tokens: 1200,
        temperature: 0.4,
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("Humi AI Gateway error:", response.status, detail.slice(0, 500));
      return NextResponse.json({ error: response.status === 401 || response.status === 403
        ? "The AI Gateway key was rejected. Please ask the administrator to check the Vercel key."
        : "Humi AI is temporarily unavailable. Please try again shortly." }, { status: 502 });
    }

    const result = await response.json();
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      return NextResponse.json({ error: "Humi AI returned an empty response. Please try again." }, { status: 502 });
    }
    return NextResponse.json({ answer: answer.trim() });
  } catch (error) {
    console.error("Humi AI request failed:", error);
    return NextResponse.json({ error: "Unable to reach Humi AI right now. Please try again." }, { status: 500 });
  }
}
