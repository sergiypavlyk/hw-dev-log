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

type CreateTaskInput = {
  title?: unknown;
  description?: unknown;
  status?: unknown;
  priority?: unknown;
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");

  const where: {
    status?: TaskStatus;
    priority?: TaskPriority;
  } = {};

  if (status) {
    const mappedStatus = statusMap[status];
    if (!mappedStatus) {
      return NextResponse.json(
        { error: "Invalid status. Use todo, in-progress, or done." },
        { status: 400 },
      );
    }
    where.status = mappedStatus;
  }

  if (priority) {
    const mappedPriority = priorityMap[priority];
    if (!mappedPriority) {
      return NextResponse.json(
        { error: "Invalid priority. Use low, medium, or high." },
        { status: 400 },
      );
    }
    where.priority = mappedPriority;
  }

  const tasks = await prisma.task.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(tasks);
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as CreateTaskInput;
  const { title, description, status, priority } = body;

  if (typeof title !== "string" || title.trim().length === 0) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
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

  const task = await prisma.task.create({
    data: {
      title: title.trim(),
      description: typeof description === "string" ? description.trim() || null : null,
      status: mappedStatus,
      priority: mappedPriority,
    },
  });

  return NextResponse.json(task, { status: 201 });
}
