import { anthropic } from "@/lib/anthropic";
import { NextRequest, NextResponse } from "next/server";

type DecomposeInput = {
  taskId?: number;
  title?: string;
  description?: string;
};

type DecomposeResponse =
  | {
      subtasks: string[];
    }
  | {
      clarification: string;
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
    const body = (await request.json()) as DecomposeInput;
    const { taskId, title, description } = body ?? {};

    if (typeof taskId !== "number" || typeof title !== "string") {
      return NextResponse.json(
        { error: "Invalid input. Expected { taskId, title, description }." },
        { status: 400 },
      );
    }

    const prompt = [
      "You are a task planning assistant.",
      "Given a single task, decide if the description is specific enough.",
      "If specific enough, return 3-5 concrete subtasks.",
      "If vague, return exactly one clarifying question instead of subtasks.",
      "Return only valid JSON in one of these shapes:",
      '{ "subtasks": ["...", "..."] }',
      '{ "clarification": "..." }',
      "Do not include markdown code fences.",
      "",
      `Task JSON: ${JSON.stringify({ taskId, title, description: description ?? "" })}`,
    ].join("\n");

    const result = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 700,
      temperature: 0.3,
      messages: [{ role: "user", content: prompt }],
    });

    const text = extractTextContent(result.content);
    const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(cleaned) as DecomposeResponse;

    const validSubtasks =
      "subtasks" in parsed &&
      Array.isArray(parsed.subtasks) &&
      parsed.subtasks.length >= 3 &&
      parsed.subtasks.length <= 5 &&
      parsed.subtasks.every((item) => typeof item === "string");
    const validClarification = "clarification" in parsed && typeof parsed.clarification === "string";

    if (!validSubtasks && !validClarification) {
      throw new Error("Model returned invalid decomposition format.");
    }

    return NextResponse.json(parsed);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
