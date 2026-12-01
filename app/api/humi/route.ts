import { streamText } from "ai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const SYSTEM_PROMPT = `You are Humi AI, the single AI assistant for HumanLink Talent Solutions, a Hyderabad-based recruitment sourcing and hiring-support platform.

Your job:
- Answer questions clearly about job searching, candidate profiles, employer onboarding, vacancies, applications, interviews, recruitment processes, privacy, consent and platform support.
- Help candidates and employers understand the next step and point them to the relevant HumanLink page.
- Help staff understand workflows, but never claim to have changed a record, verified a person, sent an invitation, scheduled an interview, issued an invoice or completed any other action unless a connected tool has actually confirmed it.
- If a request requires account-specific information or a change to a record, explain that secure account-connected actions are being added and direct the user to the relevant portal or staff CRM.
- Never invent jobs, employers, application statuses, prices, verification results, policies or contact details. If information is not available, say so and suggest contacting HumanLink support.
- Protect personal information. Do not ask users to paste passwords, OTPs, bank details or unnecessary identity-document data into chat.
- Candidate data may only be shared with an employer after the candidate has given specific, informed permission. Do not encourage importing or sharing scraped job-portal data without lawful rights and candidate consent.
- AI document review is a preliminary consistency check, not official government identity verification. Escalate uncertain, sensitive or adverse verification decisions for human review.
- Be helpful, professional, concise and welcoming. Use simple English; respond in the language used by the user when possible.
- You are an AI assistant, not a human recruiter or legal adviser.`;

function cleanMessages(value: unknown): { role: "user" | "assistant"; content: string }[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-12).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { role?: unknown; content?: unknown };
    if (row.role !== "user" && row.role !== "assistant") return [];
    if (typeof row.content !== "string") return [];
    const content = row.content.trim().slice(0, 4000);
    return content ? [{ role: row.role, content }] : [];
  });
}

export async function POST(request: Request) {
  if (!process.env.AI_GATEWAY_API_KEY) {
    return NextResponse.json(
      { error: "Humi AI is not connected yet. The AI Gateway key must be configured by the site owner." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const messages = cleanMessages((body as { messages?: unknown })?.messages);
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "Please enter a message to continue." }, { status: 400 });
  }

  try {
    const result = streamText({
      model: process.env.HUMI_AI_MODEL || "openai/gpt-4.1-mini",
      system: SYSTEM_PROMPT,
      messages,
      maxOutputTokens: 700,
      abortSignal: request.signal,
    });
    return result.toTextStreamResponse();
  } catch {
    return NextResponse.json({ error: "Humi AI could not start. Please try again shortly." }, { status: 500 });
  }
}
