"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

type Status = "todo" | "in-progress" | "done";
type Priority = "low" | "medium" | "high";

type Task = {
  id: number;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done";
  priority: Priority;
  createdAt: string;
};

type TaskFormValues = {
  title: string;
  description: string;
  status: Status;
  priority: Priority;
};

type PrioritizedItem = {
  id: number;
  title: string;
  reasoning: string;
};

type DecomposeResult =
  | {
      subtasks: string[];
      clarification?: never;
    }
  | {
      clarification: string;
      subtasks?: never;
    };

const defaultFormValues: TaskFormValues = {
  title: "",
  description: "",
  status: "todo",
  priority: "medium",
};

const statusLabelMap: Record<Task["status"], string> = {
  todo: "Todo",
  in_progress: "In Progress",
  done: "Done",
};

const statusBadgeClasses: Record<Task["status"], string> = {
  todo: "bg-slate-100 text-slate-700",
  in_progress: "bg-blue-100 text-blue-700",
  done: "bg-emerald-100 text-emerald-700",
};

const priorityBadgeClasses: Record<Priority, string> = {
  low: "bg-zinc-100 text-zinc-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-rose-100 text-rose-700",
};

function toFormStatus(status: Task["status"]): Status {
  return status === "in_progress" ? "in-progress" : status;
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"" | Status>("");
  const [priorityFilter, setPriorityFilter] = useState<"" | Priority>("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formValues, setFormValues] = useState<TaskFormValues>(defaultFormValues);
  const [isPrioritizeLoading, setIsPrioritizeLoading] = useState(false);
  const [prioritizedItems, setPrioritizedItems] = useState<PrioritizedItem[]>([]);
  const [isPrioritizeModalOpen, setIsPrioritizeModalOpen] = useState(false);
  const [decomposeLoadingTaskId, setDecomposeLoadingTaskId] = useState<number | null>(null);
  const [isClarificationSubmitting, setIsClarificationSubmitting] = useState(false);
  const [decomposeTaskTitle, setDecomposeTaskTitle] = useState("");
  const [decomposeSourceTask, setDecomposeSourceTask] = useState<Task | null>(null);
  const [decomposeResult, setDecomposeResult] = useState<DecomposeResult | null>(null);
  const [clarificationAnswer, setClarificationAnswer] = useState("");
  const [isDecomposeModalOpen, setIsDecomposeModalOpen] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (statusFilter) {
      params.set("status", statusFilter);
    }
    if (priorityFilter) {
      params.set("priority", priorityFilter);
    }
    const query = params.toString();
    return query ? `?${query}` : "";
  }, [statusFilter, priorityFilter]);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`/api/tasks${queryString}`);
      if (!response.ok) {
        throw new Error("Failed to fetch tasks.");
      }

      const data = (await response.json()) as Task[];
      setTasks(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  function openCreateModal() {
    setEditingTask(null);
    setFormValues(defaultFormValues);
    setIsModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setFormValues({
      title: task.title,
      description: task.description ?? "",
      status: toFormStatus(task.status),
      priority: task.priority,
    });
    setIsModalOpen(true);
  }

  function closeModal() {
    if (isSubmitting) {
      return;
    }

    setIsModalOpen(false);
    setEditingTask(null);
    setFormValues(defaultFormValues);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formValues.title.trim()) {
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const method = editingTask ? "PUT" : "POST";
      const url = editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formValues.title.trim(),
          description: formValues.description.trim(),
          status: formValues.status,
          priority: formValues.priority,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to ${editingTask ? "update" : "create"} task.`);
      }

      closeModal();
      await fetchTasks();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(taskId: number) {
    const shouldDelete = window.confirm("Delete this task?");
    if (!shouldDelete) {
      return;
    }

    try {
      setError(null);
      const response = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      if (!response.ok) {
        throw new Error("Failed to delete task.");
      }

      await fetchTasks();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    }
  }

  async function handlePrioritize() {
    try {
      setIsPrioritizeLoading(true);
      setError(null);

      const response = await fetch("/api/ai/prioritize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks }),
      });

      const data = (await response.json()) as { prioritized?: PrioritizedItem[]; error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Failed to prioritize tasks.");
      }

      if (!Array.isArray(data.prioritized)) {
        throw new Error("Invalid prioritize response.");
      }

      setPrioritizedItems(data.prioritized);
      setIsPrioritizeModalOpen(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setIsPrioritizeLoading(false);
    }
  }

  async function handleDecompose(task: Task) {
    try {
      setDecomposeLoadingTaskId(task.id);
      setError(null);

      const response = await fetch("/api/ai/decompose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: task.id,
          title: task.title,
          description: task.description ?? "",
        }),
      });

      const data = (await response.json()) as DecomposeResult & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Failed to decompose task.");
      }

      if (!("subtasks" in data) && !("clarification" in data)) {
        throw new Error("Invalid decompose response.");
      }

      setDecomposeTaskTitle(task.title);
      setDecomposeSourceTask(task);
      setDecomposeResult(data);
      setClarificationAnswer("");
      setIsDecomposeModalOpen(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setDecomposeLoadingTaskId(null);
    }
  }

  async function handleClarificationSubmit() {
    const answer = clarificationAnswer.trim();
    if (!decomposeSourceTask || !answer) {
      return;
    }

    try {
      setIsClarificationSubmitting(true);
      setError(null);
      setClarificationAnswer("");

      const enrichedDescription = [
        decomposeSourceTask.description ?? "",
        "",
        `User clarification: ${answer}`,
      ]
        .join("\n")
        .trim();

      const response = await fetch("/api/ai/decompose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: decomposeSourceTask.id,
          title: decomposeSourceTask.title,
          description: enrichedDescription,
        }),
      });

      const data = (await response.json()) as DecomposeResult & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Failed to decompose task.");
      }

      if (!("subtasks" in data) && !("clarification" in data)) {
        throw new Error("Invalid decompose response.");
      }

      setDecomposeResult(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
    } finally {
      setIsClarificationSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <section className="mx-auto w-full max-w-4xl space-y-6">
        <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Task Tracker</h1>
              <p className="mt-1 text-sm text-slate-500">Organize and update your work in one place.</p>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
            >
              Add Task
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 block text-slate-600">Status</span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as "" | Status)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none ring-slate-200 focus:ring"
              >
                <option value="">All statuses</option>
                <option value="todo">Todo</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </label>

            <label className="text-sm">
              <span className="mb-1 block text-slate-600">Priority</span>
              <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value as "" | Priority)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none ring-slate-200 focus:ring"
              >
                <option value="">All priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => void handlePrioritize()}
              disabled={isPrioritizeLoading || tasks.length === 0}
              className="inline-flex items-center justify-center rounded-md border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-medium text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPrioritizeLoading ? "Prioritizing..." : "✨ Prioritize with AI"}
            </button>
          </div>
        </header>

        {error ? (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        ) : null}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            Loading tasks...
          </div>
        ) : tasks.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            No tasks found.
          </div>
        ) : (
          <div className="grid gap-4">
            {tasks.map((task) => (
              <article key={task.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <h2 className="text-lg font-semibold">{task.title}</h2>
                    <p className="text-sm text-slate-600">{task.description || "No description."}</p>
                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClasses[task.status]}`}
                      >
                        {statusLabelMap[task.status]}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${priorityBadgeClasses[task.priority]}`}
                      >
                        {task.priority}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Created {new Date(task.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDecompose(task)}
                      disabled={decomposeLoadingTaskId === task.id}
                      className="rounded-md border border-violet-200 px-3 py-1.5 text-sm font-medium text-violet-700 transition hover:bg-violet-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {decomposeLoadingTaskId === task.id ? "Analyzing..." : "🔍 Decompose"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(task.id)}
                      className="rounded-md border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {isModalOpen ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">{editingTask ? "Edit Task" : "Add Task"}</h3>
              <button
                type="button"
                onClick={closeModal}
                className="rounded p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
              <label className="block text-sm">
                <span className="mb-1 block text-slate-600">Title *</span>
                <input
                  required
                  value={formValues.title}
                  onChange={(event) => setFormValues((prev) => ({ ...prev, title: event.target.value }))}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none ring-slate-200 focus:ring"
                  placeholder="Task title"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block text-slate-600">Description</span>
                <textarea
                  value={formValues.description}
                  onChange={(event) => setFormValues((prev) => ({ ...prev, description: event.target.value }))}
                  className="min-h-24 w-full rounded-md border border-slate-300 px-3 py-2 outline-none ring-slate-200 focus:ring"
                  placeholder="Task description"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm">
                  <span className="mb-1 block text-slate-600">Status</span>
                  <select
                    value={formValues.status}
                    onChange={(event) =>
                      setFormValues((prev) => ({ ...prev, status: event.target.value as Status }))
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 outline-none ring-slate-200 focus:ring"
                  >
                    <option value="todo">Todo</option>
                    <option value="in-progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </label>

                <label className="block text-sm">
                  <span className="mb-1 block text-slate-600">Priority</span>
                  <select
                    value={formValues.priority}
                    onChange={(event) =>
                      setFormValues((prev) => ({ ...prev, priority: event.target.value as Priority }))
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 outline-none ring-slate-200 focus:ring"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Saving..." : editingTask ? "Update Task" : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {isPrioritizeModalOpen ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">AI Prioritized Tasks</h3>
              <button
                type="button"
                onClick={() => setIsPrioritizeModalOpen(false)}
                className="rounded p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            {prioritizedItems.length === 0 ? (
              <p className="text-sm text-slate-500">No prioritized tasks returned.</p>
            ) : (
              <ul className="space-y-3">
                {prioritizedItems.map((item, index) => (
                  <li key={`${item.id}-${index}`} className="rounded-lg border border-slate-200 p-3">
                    <p className="text-sm font-semibold text-slate-900">
                      {index + 1}. {item.title}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{item.reasoning}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {isDecomposeModalOpen ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/40 px-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">AI Decomposition</h3>
              <button
                type="button"
                onClick={() => {
                  setIsDecomposeModalOpen(false);
                  setDecomposeSourceTask(null);
                  setClarificationAnswer("");
                }}
                className="rounded p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            <p className="mb-3 text-sm font-medium text-slate-800">{decomposeTaskTitle}</p>
            {decomposeResult && Array.isArray(decomposeResult.subtasks) ? (
              <ul className="space-y-2">
                {decomposeResult.subtasks.map((subtask, index) => (
                  <li key={`${subtask}-${index}`} className="flex items-start gap-2 rounded-md border border-slate-200 p-2">
                    <input type="checkbox" className="mt-0.5 size-4 rounded border-slate-300" readOnly />
                    <span className="text-sm text-slate-700">{subtask}</span>
                  </li>
                ))}
              </ul>
            ) : decomposeResult && typeof decomposeResult.clarification === "string" ? (
              <div className="space-y-3">
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {decomposeResult.clarification}
                </div>
                <label className="block text-sm">
                  <span className="mb-1 block text-slate-600">Your answer</span>
                  <input
                    value={clarificationAnswer}
                    onChange={(event) => setClarificationAnswer(event.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none ring-slate-200 focus:ring"
                    placeholder="Type your clarification..."
                  />
                </label>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleClarificationSubmit()}
                    disabled={isClarificationSubmitting || !clarificationAnswer.trim()}
                    className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isClarificationSubmitting ? "Submitting..." : "Submit answer"}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No decomposition data available.</p>
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}
