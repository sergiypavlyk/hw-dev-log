import { TaskPriority, TaskStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

const statusMap: Record<string, TaskStatus> = {
  todo: TaskStatus.todo,
  "in-progress": TaskStatus.in_progress,
  done: TaskStatus.done,
};

const priorityMap: Record<string, TaskPriority> = {
  low: TaskPriority.low,
  medium: TaskPriority.medium,
  high: TaskPriority.high,
};

type UpdateTaskInput = {
  title?: unknown;
  description?: unknown;
  status?: unknown;
  priority?: unknown;
};

function parseTaskId(rawId: string) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const id = parseTaskId(params.id);
  if (!id) {
    return NextResponse.json({ error: "Invalid task id." }, { status: 400 });
  }

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  return NextResponse.json(task);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const id = parseTaskId(params.id);
  if (!id) {
    return NextResponse.json({ error: "Invalid task id." }, { status: 400 });
  }

  const body = (await request.json()) as UpdateTaskInput;
  const { title, description, status, priority } = body;

  if (title !== undefined && (typeof title !== "string" || title.trim().length === 0)) {
    return NextResponse.json({ error: "Title must be a non-empty string." }, { status: 400 });
  }

  if (description !== undefined && description !== null && typeof description !== "string") {
    return NextResponse.json({ error: "Description must be a string." }, { status: 400 });
  }

  const mappedStatus =
    status === undefined ? undefined : typeof status === "string" ? statusMap[status] : undefined;
  if (status !== undefined && !mappedStatus) {
    return NextResponse.json(
      { error: "Invalid status. Use todo, in-progress, or done." },
      { status: 400 },
    );
  }

  const mappedPriority =
    priority === undefined
      ? undefined
      : typeof priority === "string"
        ? priorityMap[priority]
        : undefined;
  if (priority !== undefined && !mappedPriority) {
    return NextResponse.json(
      { error: "Invalid priority. Use low, medium, or high." },
      { status: 400 },
    );
  }

  try {
    const task = await prisma.task.update({
      where: { id },
      data: {
        title: typeof title === "string" ? title.trim() : undefined,
        description:
          description === null ? null : typeof description === "string" ? description.trim() : undefined,
        status: mappedStatus,
        priority: mappedPriority,
      },
    });

    return NextResponse.json(task);
  } catch {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const id = parseTaskId(params.id);
  if (!id) {
    return NextResponse.json({ error: "Invalid task id." }, { status: 400 });
  }

  try {
    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }
}
