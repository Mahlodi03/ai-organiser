import { GoogleGenAI } from "@google/genai";
import type { ActionItem, ExtractResult } from "@/lib/types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";

const schema = {
  type: "object",
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    actionItems: {
      type: "array",
      items: {
        type: "object",
        properties: {
          task: { type: "string" },
          owner: { type: ["string", "null"] },
          dueDate: { type: ["string", "null"] },
          needsClarification: { type: ["string", "null"] },
        },
        required: ["task", "owner", "dueDate", "needsClarification"],
      },
    },
  },
  required: ["title", "summary", "actionItems"],
};

function buildPrompt(notes: string, today: string) {
  return `You turn messy notes into a short summary and a list of action items.

Today's date is ${today}.

Rules:
- "title": a short title for these notes, at most 8 words.
- "summary": 2 to 4 sentences covering the main points.
- "actionItems": every task someone needs to do.
- "owner": the person responsible, only if the notes name them. If no one is named, use null. Never guess.
- "dueDate": the due date in YYYY-MM-DD format, only if the notes give one. Convert relative dates such as "next Friday" using today's date. If there is no date, use null. Never guess.
- "needsClarification": if a task is vague, or the owner or date is unclear, explain what is missing in one short sentence. Otherwise use null.
- If there are no tasks, return an empty list.

Notes:
"""
${notes}
"""`;
}

function cleanItem(item: ActionItem, notes: string): ActionItem {
  const owner = item.owner?.trim() || null;
  const ownerInNotes = owner !== null && notes.toLowerCase().includes(owner.toLowerCase());
  const dateIsValid = item.dueDate !== null && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate) && !Number.isNaN(Date.parse(item.dueDate));

  const problems: string[] = [];
  if (item.needsClarification) problems.push(item.needsClarification);
  if (owner && !ownerInNotes) problems.push(`The AI suggested "${owner}" as the owner, but that name is not in the notes.`);
  if (item.dueDate && !dateIsValid) problems.push(`The AI returned an unreadable date ("${item.dueDate}").`);

  return {
    task: item.task.trim(),
    owner: ownerInNotes ? owner : null,
    dueDate: dateIsValid ? item.dueDate : null,
    needsClarification: problems.length ? problems.join(" ") : null,
  };
}

export async function POST(request: Request) {
  const { notes, today } = await request.json();

  if (typeof notes !== "string" || notes.trim().length === 0) {
    return Response.json({ error: "Please paste some notes first." }, { status: 400 });
  }
  if (!process.env.GEMINI_API_KEY) {
    return Response.json({ error: "The GEMINI_API_KEY is missing from .env.local." }, { status: 500 });
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: buildPrompt(notes, today ?? new Date().toISOString().slice(0, 10)),
            config: {
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        httpOptions: { timeout: 30000 },
      },
    });

    const result = JSON.parse(response.text ?? "") as ExtractResult;
    const cleaned: ExtractResult = {
      title: result.title,
      summary: result.summary,
      actionItems: (result.actionItems ?? []).map((item) => cleanItem(item, notes)),
    };

    return Response.json(cleaned);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "The AI could not process these notes. Please try again." }, { status: 502 });
  }
}