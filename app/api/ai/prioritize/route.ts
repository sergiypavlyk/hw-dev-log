import { anthropic } from "@/lib/anthropic";
import { NextRequest, NextResponse } from "next/server";

type TaskInput = {
  id: number;
  title: string;
  description?: string | null;
  status?: string;
  priority?: string;
  createdAt?: string;
};

type PrioritizedResponse = {
  prioritized: Array<{
    id: number;
    title: string;
    reasoning: string;
  }>;
};

function extractTextContent(content: unknown): string {
  if (!Array.isArray(content)) {
    return "";
  }

  return content
    .map((block) => {
      if (block && typeof block === "object" && "type" in block && "text" in block) {
        const typedBlock = block as { type?: string; text?: string };
        return typedBlock.type === "text" && typeof typedBlock.text === "string" ? typedBlock.text : "";
      }
      return "";
    })
    .join("")
    .trim();
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { tasks?: TaskInput[] };
    const tasks = body?.tasks;

    if (!Array.isArray(tasks)) {
      return NextResponse.json({ error: "Invalid input. Expected { tasks: Task[] }." }, { status: 400 });
    }

    const prompt = [
      "You are a productivity assistant.",
      "Analyze the following task list and prioritize the tasks from highest to lowest impact/urgency.",
      "Return only valid JSON matching this shape:",
      '{ "prioritized": [{ "id": number, "title": string, "reasoning": string }] }',
      "Each reasoning should be concise and practical (1-2 sentences).",
      "Do not include markdown code fences.",
      "",
      `Tasks JSON: ${JSON.stringify(tasks)}`,
    ].join("\n");

    const result = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 900,
      temperature: 0.2,
      messages: [{ role: "user", content: prompt }],
    });

    const text = extractTextContent(result.content);
    const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned) as PrioritizedResponse;

    if (!parsed || !Array.isArray(parsed.prioritized)) {
      throw new Error("Model returned invalid prioritization format.");
    }

    return NextResponse.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
