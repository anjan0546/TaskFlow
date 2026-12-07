"use client";

import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import type { RootState, AppDispatch } from "../redux/store";

import {
  addTask,
  deleteTask,
  toggleTask,
  setTasks,
  editTask,
  clearTasks,
  type Task,
} from "../redux/features/tasks/taskSlice";
import { setUser, clearUser } from "../redux/features/auth/authSlice";
import {
  DEFAULT_TASK_PRIORITY,
  TASK_PRIORITIES,
  normalizeTaskPriority,
  type TaskPriority,
} from "../lib/priority";

import {
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Pencil,
  X,
  Save,
  LogOut,
  Loader2,
  AlertCircle,
  Flag,
  Search,
  CheckSquare,
  ListTodo,
  Clock,
  FilterX,
  Sparkles,
  Trophy,
} from "lucide-react";

import { useState, useEffect, useCallback, useRef, type CSSProperties } from "react";

type StatusFilter = "all" | "pending" | "completed";
type PriorityFilter = "all" | TaskPriority;

interface ConfettiParticle {
  tx: string;
  ty: string;
  rot: string;
  colorClass: string;
  sizeClass: string;
}

const CONFETTI_PARTICLES: readonly ConfettiParticle[] = [
  { tx: "-38px", ty: "-34px", rot: "-140deg", colorClass: "bg-cyan-400", sizeClass: "w-2 h-2 rounded-full" },
  { tx: "38px", ty: "-34px", rot: "160deg", colorClass: "bg-emerald-400", sizeClass: "w-2 h-2 rounded-sm" },
  { tx: "-48px", ty: "-8px", rot: "-200deg", colorClass: "bg-indigo-400", sizeClass: "w-2.5 h-1.5 rounded-full" },
  { tx: "48px", ty: "-10px", rot: "210deg", colorClass: "bg-violet-400", sizeClass: "w-2 h-2 rounded-full" },
  { tx: "-22px", ty: "-48px", rot: "-90deg", colorClass: "bg-amber-300", sizeClass: "w-1.5 h-2.5 rounded-sm" },
  { tx: "22px", ty: "-48px", rot: "110deg", colorClass: "bg-rose-400", sizeClass: "w-2 h-2 rounded-full" },
  { tx: "-34px", ty: "28px", rot: "-170deg", colorClass: "bg-emerald-300", sizeClass: "w-1.5 h-1.5 rounded-full" },
  { tx: "36px", ty: "26px", rot: "145deg", colorClass: "bg-cyan-300", sizeClass: "w-2 h-1.5 rounded-sm" },
  { tx: "0px", ty: "-54px", rot: "180deg", colorClass: "bg-white", sizeClass: "w-1.5 h-1.5 rounded-full" },
  { tx: "-16px", ty: "36px", rot: "-120deg", colorClass: "bg-amber-400", sizeClass: "w-2 h-2 rounded-sm" },
  { tx: "16px", ty: "36px", rot: "130deg", colorClass: "bg-indigo-300", sizeClass: "w-1.5 h-1.5 rounded-full" },
  { tx: "0px", ty: "42px", rot: "90deg", colorClass: "bg-emerald-400", sizeClass: "w-2 h-2 rounded-full" },
];

const ENCOURAGING_MESSAGES = [
  "Momentum unlocked! Keep the streak alive.",
  "Task crushed! One step closer to your goals.",
  "Clean execution! Great progress today.",
  "Target cleared! Stay in the flow.",
];

const PRIORITY_CONFIG: Record<
  TaskPriority,
  {
    label: string;
    badgeClass: string;
    pillActiveClass: string;
    statClass: string;
    iconBgClass: string;
    ringClass: string;
    accentBarClass: string;
    topGlowClass: string;
  }
> = {
  high: {
    label: "High",
    badgeClass:
      "bg-rose-500/15 text-rose-300 border-rose-500/35 shadow-[0_0_10px_rgba(244,63,94,0.15)]",
    pillActiveClass:
      "bg-rose-500/20 text-rose-200 border-rose-400/60 shadow-[0_0_16px_rgba(244,63,94,0.25)]",
    statClass: "text-rose-400",
    iconBgClass: "bg-rose-500/10 text-rose-400 border-rose-500/25",
    ringClass:
      "ring-1 ring-rose-500/50 border-rose-400/50 shadow-[0_0_24px_rgba(244,63,94,0.12)]",
    accentBarClass:
      "bg-gradient-to-b from-rose-400 to-red-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]",
    topGlowClass: "via-rose-400/50",
  },
  medium: {
    label: "Medium",
    badgeClass:
      "bg-amber-500/15 text-amber-300 border-amber-500/35 shadow-[0_0_10px_rgba(245,158,11,0.15)]",
    pillActiveClass:
      "bg-amber-500/20 text-amber-200 border-amber-400/60 shadow-[0_0_16px_rgba(245,158,11,0.25)]",
    statClass: "text-amber-400",
    iconBgClass: "bg-amber-500/10 text-amber-400 border-amber-500/25",
    ringClass:
      "ring-1 ring-amber-500/50 border-amber-400/50 shadow-[0_0_24px_rgba(245,158,11,0.12)]",
    accentBarClass:
      "bg-gradient-to-b from-amber-300 to-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.45)]",
    topGlowClass: "via-amber-400/50",
  },
  low: {
    label: "Low",
    badgeClass:
      "bg-emerald-500/15 text-emerald-300 border-emerald-500/35 shadow-[0_0_10px_rgba(16,185,129,0.15)]",
    pillActiveClass:
      "bg-emerald-500/20 text-emerald-200 border-emerald-400/60 shadow-[0_0_16px_rgba(16,185,129,0.25)]",
    statClass: "text-emerald-400",
    iconBgClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    ringClass:
      "ring-1 ring-emerald-500/50 border-emerald-400/50 shadow-[0_0_24px_rgba(16,185,129,0.12)]",
    accentBarClass:
      "bg-gradient-to-b from-emerald-300 to-teal-500 shadow-[0_0_10px_rgba(16,185,129,0.45)]",
    topGlowClass: "via-emerald-400/50",
  },
};

export default function Home() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  // Local component states
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>(DEFAULT_TASK_PRIORITY);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  // Per-task action loading states
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Celebration animation states
  const [celebratingId, setCelebratingId] = useState<string | null>(null);
  const [celebrationToast, setCelebrationToast] = useState<{
    key: number;
    title: string;
    message: string;
    isMilestone: boolean;
  } | null>(null);
  const celebrationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Edit task states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPriority, setEditPriority] = useState<TaskPriority>(
    DEFAULT_TASK_PRIORITY
  );

  // Read tasks and user from Redux Store
  const tasks = useSelector((state: RootState) => state.tasks.tasks);
  const user = useSelector((state: RootState) => state.auth.user);

  // Task statistics
  const completedTasks = tasks.filter((task) => task.completed).length;
  const pendingTasks = tasks.length - completedTasks;
  const completionRate =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const highPriorityTasks = tasks.filter(
    (task) => normalizeTaskPriority(task.priority) === "high"
  ).length;
  const mediumPriorityTasks = tasks.filter(
    (task) => normalizeTaskPriority(task.priority) === "medium"
  ).length;
  const lowPriorityTasks = tasks.filter(
    (task) => normalizeTaskPriority(task.priority) === "low"
  ).length;

  const hasActiveFilters =
    search.trim() !== "" || filter !== "all" || priorityFilter !== "all";

  const handleResetFilters = () => {
    setSearch("");
    setFilter("all");
    setPriorityFilter("all");
  };

  const handleUnauthorized = useCallback(() => {
    dispatch(clearTasks());
    dispatch(clearUser());
    router.replace("/login");
    router.refresh();
  }, [dispatch, router]);

  // Fetch authenticated user and tasks from backend
  useEffect(() => {
    let active = true;

    async function loadDashboardData() {
      try {
        const [meRes, tasksRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/tasks", { cache: "no-store" }),
        ]);

        if (!active) return;

        if (meRes.status === 401 || tasksRes.status === 401) {
          handleUnauthorized();
          return;
        }

        const meData = await meRes.json();
        const tasksData = await tasksRes.json();

        if (!meRes.ok || !meData.success) {
          handleUnauthorized();
          return;
        }

        dispatch(setUser(meData.user));

        if (tasksRes.ok && tasksData.success) {
          dispatch(setTasks(tasksData.tasks));
        } else {
          setError(tasksData.message || "Failed to load tasks.");
        }
      } catch {
        if (active) {
          setError("Failed to connect to the server.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      active = false;
    };
  }, [dispatch, handleUnauthorized]);

  // Search and Filter
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "completed" && task.completed) ||
      (filter === "pending" && !task.completed);

    const matchesPriority =
      priorityFilter === "all" ||
      normalizeTaskPriority(task.priority) === priorityFilter;

    return matchesSearch && matchesFilter && matchesPriority;
  });

  // Add Task
  const handleAddTask = async () => {
    const trimmed = title.trim();
    if (!trimmed || submitting) return;

    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed, priority }),
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || "Failed to add task.");
        return;
      }

      dispatch(addTask(data.task));
      setTitle("");
      setPriority(DEFAULT_TASK_PRIORITY);
    } catch {
      setError("Failed to add task. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const triggerCelebration = useCallback(
    (taskId: string, taskTitle: string, willCompleteAll: boolean) => {
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);

      setCelebratingId(taskId);
      celebrationTimerRef.current = setTimeout(() => {
        setCelebratingId(null);
      }, 900);

      const randomMessage = willCompleteAll
        ? "100% Mission Complete! Every task is cleared."
        : ENCOURAGING_MESSAGES[
            Math.floor(Math.random() * ENCOURAGING_MESSAGES.length)
          ];

      setCelebrationToast({
        key: Date.now(),
        title: taskTitle,
        message: randomMessage,
        isMilestone: willCompleteAll,
      });

      toastTimerRef.current = setTimeout(() => {
        setCelebrationToast(null);
      }, 2800);
    },
    []
  );

  // Toggle Task Completion
  const handleToggleTask = async (task: {
    id: string;
    title: string;
    completed: boolean;
  }) => {
    if (togglingId === task.id) return;
    setError("");
    setTogglingId(task.id);
    const nextCompleted = !task.completed;
    const willCompleteAll =
      nextCompleted && tasks.length > 0 && completedTasks + 1 === tasks.length;

    try {
      const response = await fetch("/api/tasks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: task.id, completed: nextCompleted }),
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || "Failed to update task.");
        return;
      }

      dispatch(toggleTask(task.id));
      if (nextCompleted) {
        triggerCelebration(task.id, task.title, willCompleteAll);
      }
    } catch {
      setError("Failed to update task. Please try again.");
    } finally {
      setTogglingId(null);
    }
  };

  // Open Edit Mode
  const handleEditClick = (task: Task) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditPriority(normalizeTaskPriority(task.priority));
  };

  // Save Edited Task
  const handleSaveEdit = async () => {
    const trimmed = editTitle.trim();
    if (!trimmed || !editingId || savingEdit) return;

    setError("");
    setSavingEdit(true);

    try {
      const response = await fetch("/api/tasks", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          title: trimmed,
          priority: editPriority,
        }),
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || "Failed to update task.");
        return;
      }

      dispatch(
        editTask({
          id: editingId,
          title: data.task.title,
          priority: data.task.priority,
        })
      );

      setEditingId(null);
      setEditTitle("");
      setEditPriority(DEFAULT_TASK_PRIORITY);
    } catch {
      setError("Failed to update task. Please try again.");
    } finally {
      setSavingEdit(false);
    }
  };

  // Cancel Editing
  const handleCancelEdit = () => {
    setEditingId(null);
    setEditTitle("");
    setEditPriority(DEFAULT_TASK_PRIORITY);
  };

  // Delete Task
  const handleDeleteTask = async (id: string) => {
    if (deletingId === id) return;
    setError("");
    setDeletingId(id);

    try {
      const response = await fetch(`/api/tasks?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || "Failed to delete task.");
        return;
      }

      dispatch(deleteTask(id));
    } catch {
      setError("Failed to delete task. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  // Logout
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      dispatch(clearTasks());
      dispatch(clearUser());
      router.replace("/login");
      router.refresh();
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-cyber-grid opacity-70"
        />
        <div className="relative flex flex-col items-center gap-3.5 text-slate-400">
          <div className="p-3 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl shadow-[0_0_30px_rgba(99,102,241,0.2)]">
            <Loader2 size={28} className="animate-spin text-cyan-400" />
          </div>
          <p className="text-xs font-mono tracking-widest uppercase text-slate-400">
            Initializing Workspace...
          </p>
        </div>
      </main>
    );
  }

  const userInitial = user?.name?.trim()?.charAt(0).toUpperCase() || "U";

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 relative overflow-x-hidden">
      {/* Futuristic Cyber Grid & Dual Ambient Auras */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cyber-grid opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_45%_at_15%_0%,_rgba(56,189,248,0.12),_transparent_65%),radial-gradient(ellipse_55%_45%_at_85%_0%,_rgba(139,92,246,0.14),_transparent_65%)]"
      />

      <div className="relative max-w-5xl mx-auto px-4 py-8 sm:px-6 md:py-12">
        {/* Command Header */}
        <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-start gap-4">
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/25 via-cyan-500/15 to-violet-500/25 border border-cyan-400/30 text-cyan-300 flex items-center justify-center shrink-0 shadow-[0_0_24px_rgba(34,211,238,0.18)]">
              <CheckSquare size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <p className="text-cyan-400/90 text-[11px] font-mono font-semibold tracking-[0.2em] uppercase">
                  Your Productivity Space
                </p>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-mono text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  SYNCED
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-1 bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-transparent">
                TaskFlow
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Organize your work. Prioritize what matters.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-center">
            {user && (
              <div className="flex items-center gap-2.5 bg-slate-900/65 backdrop-blur-xl border border-white/10 pl-2 pr-3.5 py-1.5 rounded-xl text-sm text-slate-300">
                <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                  {userInitial}
                </span>
                <span className="font-medium text-white">{user.name}</span>
              </div>
            )}

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="bg-slate-900/65 backdrop-blur-xl hover:bg-slate-800/80 border border-white/10 hover:border-white/20 text-slate-300 hover:text-white px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-medium transition-all cursor-pointer disabled:opacity-60"
            >
              {loggingOut ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <LogOut size={16} />
              )}
              Logout
            </button>
          </div>
        </header>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 flex items-center justify-between gap-3 bg-rose-500/10 backdrop-blur-xl border border-rose-500/30 text-rose-200 px-4 py-3 rounded-xl text-sm shadow-[0_0_20px_rgba(244,63,94,0.12)]">
            <div className="flex items-center gap-2.5">
              <AlertCircle size={18} className="shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => setError("")}
              className="text-rose-400 hover:text-rose-200 transition-colors cursor-pointer"
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* HUD Telemetry & Statistics */}
        <section aria-label="Task statistics" className="mb-8 space-y-4">
          {/* Status Statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`relative overflow-hidden text-left bg-slate-900/55 backdrop-blur-xl hover:bg-slate-900/75 border p-5 rounded-2xl transition-all cursor-pointer ${
                filter === "all"
                  ? "border-cyan-400/50 ring-1 ring-cyan-400/30 shadow-[0_0_24px_rgba(34,211,238,0.12)]"
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">
                  Total Tasks
                </span>
                <span className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/25">
                  <ListTodo size={16} />
                </span>
              </div>
              <p className="text-3xl font-bold font-mono tabular-nums mt-3 text-white">
                {tasks.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilter((prev) =>
                  prev === "completed" ? "all" : "completed"
                )
              }
              className={`relative overflow-hidden text-left bg-slate-900/55 backdrop-blur-xl hover:bg-slate-900/75 border p-5 rounded-2xl transition-all cursor-pointer ${
                filter === "completed"
                  ? "border-emerald-400/50 ring-1 ring-emerald-400/30 shadow-[0_0_24px_rgba(16,185,129,0.12)]"
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">
                  Completed
                </span>
                <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                  <CheckCircle2 size={16} />
                </span>
              </div>
              <p className="text-3xl font-bold font-mono tabular-nums text-emerald-400 mt-3">
                {completedTasks}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilter((prev) => (prev === "pending" ? "all" : "pending"))
              }
              className={`relative overflow-hidden text-left bg-slate-900/55 backdrop-blur-xl hover:bg-slate-900/75 border p-5 rounded-2xl transition-all cursor-pointer ${
                filter === "pending"
                  ? "border-amber-400/50 ring-1 ring-amber-400/30 shadow-[0_0_24px_rgba(245,158,11,0.12)]"
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">
                  Pending
                </span>
                <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/25">
                  <Clock size={16} />
                </span>
              </div>
              <p className="text-3xl font-bold font-mono tabular-nums text-amber-400 mt-3">
                {pendingTasks}
              </p>
            </button>
          </div>

          {/* Priority Statistics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() =>
                setPriorityFilter((prev) => (prev === "high" ? "all" : "high"))
              }
              className={`relative overflow-hidden text-left bg-slate-900/55 backdrop-blur-xl hover:bg-slate-900/75 border p-5 rounded-2xl transition-all cursor-pointer ${
                priorityFilter === "high"
                  ? PRIORITY_CONFIG.high.ringClass
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${PRIORITY_CONFIG.high.topGlowClass} to-transparent`}
              />
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">
                  High Priority Tasks
                </span>
                <span
                  className={`p-2 rounded-lg border ${PRIORITY_CONFIG.high.iconBgClass}`}
                >
                  <Flag size={16} />
                </span>
              </div>
              <p
                className={`text-3xl font-bold font-mono tabular-nums mt-3 ${PRIORITY_CONFIG.high.statClass}`}
              >
                {highPriorityTasks}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setPriorityFilter((prev) =>
                  prev === "medium" ? "all" : "medium"
                )
              }
              className={`relative overflow-hidden text-left bg-slate-900/55 backdrop-blur-xl hover:bg-slate-900/75 border p-5 rounded-2xl transition-all cursor-pointer ${
                priorityFilter === "medium"
                  ? PRIORITY_CONFIG.medium.ringClass
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${PRIORITY_CONFIG.medium.topGlowClass} to-transparent`}
              />
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">
                  Medium Priority Tasks
                </span>
                <span
                  className={`p-2 rounded-lg border ${PRIORITY_CONFIG.medium.iconBgClass}`}
                >
                  <Flag size={16} />
                </span>
              </div>
              <p
                className={`text-3xl font-bold font-mono tabular-nums mt-3 ${PRIORITY_CONFIG.medium.statClass}`}
              >
                {mediumPriorityTasks}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setPriorityFilter((prev) => (prev === "low" ? "all" : "low"))
              }
              className={`relative overflow-hidden text-left bg-slate-900/55 backdrop-blur-xl hover:bg-slate-900/75 border p-5 rounded-2xl transition-all cursor-pointer ${
                priorityFilter === "low"
                  ? PRIORITY_CONFIG.low.ringClass
                  : "border-white/10 hover:border-white/20"
              }`}
            >
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${PRIORITY_CONFIG.low.topGlowClass} to-transparent`}
              />
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-xs font-mono uppercase tracking-wider">
                  Low Priority Tasks
                </span>
                <span
                  className={`p-2 rounded-lg border ${PRIORITY_CONFIG.low.iconBgClass}`}
                >
                  <Flag size={16} />
                </span>
              </div>
              <p
                className={`text-3xl font-bold font-mono tabular-nums mt-3 ${PRIORITY_CONFIG.low.statClass}`}
              >
                {lowPriorityTasks}
              </p>
            </button>
          </div>

          {/* Completion Progress Bar */}
          {tasks.length > 0 && (
            <div className="bg-slate-900/55 backdrop-blur-xl border border-white/10 px-5 py-3.5 rounded-2xl flex items-center gap-4">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 whitespace-nowrap">
                Overall Progress
              </span>
              <div className="flex-1 h-2 bg-slate-800/90 rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(34,211,238,0.45)]"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
              <span className="text-xs font-mono font-semibold text-cyan-300 tabular-nums whitespace-nowrap">
                {completionRate}%
              </span>
            </div>
          )}
        </section>

        {/* Command-Style Add Task */}
        <section className="relative overflow-hidden bg-slate-900/60 backdrop-blur-xl border border-white/10 p-5 sm:p-6 rounded-2xl mb-6 shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent" />
          <div className="flex items-center gap-2 mb-4">
            <Sparkles size={16} className="text-cyan-400" />
            <h2 className="text-base font-semibold tracking-tight text-white">
              Add New Task
            </h2>
          </div>

          <div className="flex flex-col gap-3.5">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddTask();
                }}
                placeholder="What do you need to accomplish?"
                className="flex-1 bg-slate-950/70 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20 transition-all"
              />

              <button
                onClick={handleAddTask}
                disabled={submitting || !title.trim()}
                className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 disabled:opacity-45 disabled:cursor-not-allowed px-6 py-3 rounded-xl font-medium text-white flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 shadow-[0_0_20px_rgba(99,102,241,0.35)]"
              >
                {submitting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Plus size={18} />
                )}
                Add Task
              </button>
            </div>

            {/* Priority Selector Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1">
                Priority
              </span>
              {TASK_PRIORITIES.map((p) => {
                const cfg = PRIORITY_CONFIG[p];
                const isSelected = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    aria-pressed={isSelected}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                      isSelected
                        ? cfg.pillActiveClass
                        : "bg-slate-950/50 text-slate-400 border-white/10 hover:text-slate-200 hover:border-white/20"
                    }`}
                  >
                    <Flag size={12} />
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Search and Filter */}
        <section className="flex flex-col md:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900/55 backdrop-blur-xl border border-white/10 rounded-xl pl-10 pr-10 py-3 text-white placeholder-slate-500 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20 transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as StatusFilter)}
              aria-label="Filter by completion status"
              className="flex-1 sm:flex-initial bg-slate-900/55 backdrop-blur-xl border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20 cursor-pointer"
            >
              <option value="all" className="bg-slate-900">
                All Tasks
              </option>
              <option value="pending" className="bg-slate-900">
                Pending
              </option>
              <option value="completed" className="bg-slate-900">
                Completed
              </option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as PriorityFilter)
              }
              aria-label="Filter by priority"
              className="flex-1 sm:flex-initial bg-slate-900/55 backdrop-blur-xl border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-200 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20 cursor-pointer"
            >
              <option value="all" className="bg-slate-900">
                All Priorities
              </option>
              <option value="high" className="bg-slate-900">
                High
              </option>
              <option value="medium" className="bg-slate-900">
                Medium
              </option>
              <option value="low" className="bg-slate-900">
                Low
              </option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-slate-900/55 backdrop-blur-xl hover:bg-slate-800/80 border border-white/10 hover:border-white/20 text-cyan-300 hover:text-cyan-200 text-sm font-medium transition-all cursor-pointer"
                title="Reset all filters"
              >
                <FilterX size={16} />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </section>

        {/* Task List */}
        <section className="relative overflow-hidden bg-slate-900/55 backdrop-blur-xl border border-white/10 p-5 sm:p-6 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold tracking-tight text-white">
              My Tasks
            </h2>
            <span className="text-[11px] font-mono font-medium text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-3 py-1 rounded-full">
              {hasActiveFilters
                ? `Showing ${filteredTasks.length} of ${tasks.length}`
                : `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`}
            </span>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="text-center py-12 px-4 border border-dashed border-white/10 rounded-xl bg-slate-950/30">
              {tasks.length === 0 ? (
                <>
                  <ListTodo
                    size={32}
                    className="mx-auto text-slate-600 mb-3"
                  />
                  <p className="text-slate-200 font-medium">No tasks yet</p>
                  <p className="text-slate-500 text-sm mt-1">
                    Add your first task above to get started.
                  </p>
                </>
              ) : (
                <>
                  <FilterX
                    size={32}
                    className="mx-auto text-slate-600 mb-3"
                  />
                  <p className="text-slate-200 font-medium">
                    No matching tasks
                  </p>
                  <p className="text-slate-500 text-sm mt-1">
                    Try adjusting your search or filter criteria.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-sm font-medium text-cyan-300 transition-colors cursor-pointer"
                  >
                    Reset filters
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTasks.map((task) => {
                const taskPriority = normalizeTaskPriority(task.priority);
                const priorityStyle = PRIORITY_CONFIG[taskPriority];
                const isEditing = editingId === task.id;
                const isToggling = togglingId === task.id;
                const isDeleting = deletingId === task.id;
                const isCelebrating = celebratingId === task.id;

                return (
                  <div
                    key={task.id}
                    className={`group relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/55 hover:bg-slate-900/80 border p-4 pl-5 rounded-xl transition-all ${
                      isCelebrating
                        ? "border-emerald-400/60 ring-1 ring-emerald-400/35 shadow-[0_0_28px_rgba(16,185,129,0.2)]"
                        : isEditing
                          ? "border-cyan-400/50 ring-1 ring-cyan-400/25 shadow-[0_0_20px_rgba(34,211,238,0.12)]"
                          : "border-white/10 hover:border-white/20"
                    }`}
                  >
                    {/* Shimmer Sweep on Completion */}
                    {isCelebrating && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent animate-shimmer-sweep"
                      />
                    )}

                    {/* Left Priority Accent Strip */}
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full ${priorityStyle.accentBarClass} ${
                        task.completed ? "opacity-40" : "opacity-90"
                      }`}
                    />

                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Toggle Complete + Burst Particles */}
                      <div className="relative shrink-0">
                        {isCelebrating && (
                          <>
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400/80 animate-ring-pulse"
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20"
                            >
                              {CONFETTI_PARTICLES.map((particle, idx) => (
                                <span
                                  key={idx}
                                  style={
                                    {
                                      "--tx": particle.tx,
                                      "--ty": particle.ty,
                                      "--rot": particle.rot,
                                    } as CSSProperties
                                  }
                                  className={`absolute -left-1 -top-1 animate-confetti-burst ${particle.sizeClass} ${particle.colorClass}`}
                                />
                              ))}
                            </span>
                          </>
                        )}
                        <button
                          onClick={() => handleToggleTask(task)}
                          disabled={isEditing || isToggling || isDeleting}
                          aria-label={
                            task.completed
                              ? `Mark "${task.title}" as pending`
                              : `Mark "${task.title}" as completed`
                          }
                          className="relative z-10 cursor-pointer disabled:opacity-50 transition-transform active:scale-95"
                        >
                          {isToggling ? (
                            <Loader2
                              size={22}
                              className="animate-spin text-cyan-400"
                            />
                          ) : task.completed ? (
                            <CheckCircle2
                              size={22}
                              className="text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                            />
                          ) : (
                            <Circle
                              size={22}
                              className="text-slate-500 hover:text-cyan-400 transition-colors"
                            />
                          )}
                        </button>
                      </div>

                      {/* Task Title / Edit Input */}
                      {isEditing ? (
                        <div className="flex flex-col sm:flex-row gap-2 flex-1 min-w-0">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleSaveEdit();
                              if (e.key === "Escape") handleCancelEdit();
                            }}
                            autoFocus
                            className="flex-1 min-w-0 bg-slate-900 border border-white/15 px-3.5 py-2 rounded-lg text-white outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
                          />
                          <select
                            value={editPriority}
                            onChange={(e) =>
                              setEditPriority(e.target.value as TaskPriority)
                            }
                            aria-label="Edit task priority"
                            className="bg-slate-900 border border-white/15 px-3 py-2 rounded-lg text-sm text-slate-200 outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20 cursor-pointer"
                          >
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                          </select>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5 min-w-0 flex-1">
                          <span
                            className={`break-words text-sm sm:text-base transition-colors ${
                              task.completed
                                ? "line-through text-slate-500"
                                : "text-slate-100"
                            }`}
                          >
                            {task.title}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border shrink-0 ${priorityStyle.badgeClass}`}
                          >
                            <Flag size={11} />
                            {priorityStyle.label}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Edit / Save / Cancel / Delete */}
                    <div className="flex items-center gap-1.5 justify-end shrink-0">
                      {isEditing ? (
                        <>
                          <button
                            onClick={handleSaveEdit}
                            disabled={!editTitle.trim() || savingEdit}
                            className="p-2 rounded-lg text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/15 disabled:opacity-40 cursor-pointer transition-colors"
                            title="Save changes"
                            aria-label="Save changes"
                          >
                            {savingEdit ? (
                              <Loader2 size={18} className="animate-spin" />
                            ) : (
                              <Save size={18} />
                            )}
                          </button>

                          <button
                            onClick={handleCancelEdit}
                            disabled={savingEdit}
                            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                            title="Cancel editing"
                            aria-label="Cancel editing"
                          >
                            <X size={18} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleEditClick(task)}
                            disabled={isDeleting}
                            className="p-2 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-cyan-500/10 cursor-pointer transition-colors"
                            title="Edit task"
                            aria-label={`Edit "${task.title}"`}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            disabled={isDeleting}
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer transition-colors"
                            title="Delete task"
                            aria-label={`Delete "${task.title}"`}
                          >
                            {isDeleting ? (
                              <Loader2 size={17} className="animate-spin" />
                            ) : (
                              <Trash2 size={17} />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Futuristic Celebration Toast */}
      {celebrationToast && (
        <div
          key={celebrationToast.key}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-6 right-6 z-50 max-w-sm animate-toast-pop"
        >
          <div
            className={`relative overflow-hidden flex items-center gap-3.5 px-4 py-3.5 rounded-2xl backdrop-blur-xl border shadow-[0_18px_45px_rgba(0,0,0,0.5)] ${
              celebrationToast.isMilestone
                ? "bg-slate-900/90 border-amber-400/50 shadow-[0_0_30px_rgba(245,158,11,0.22)]"
                : "bg-slate-900/85 border-emerald-400/40 shadow-[0_0_30px_rgba(16,185,129,0.2)]"
            }`}
          >
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
                celebrationToast.isMilestone
                  ? "via-amber-300/70"
                  : "via-emerald-400/70"
              } to-transparent`}
            />
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                celebrationToast.isMilestone
                  ? "bg-amber-500/15 border-amber-400/35 text-amber-300"
                  : "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
              }`}
            >
              {celebrationToast.isMilestone ? (
                <Trophy size={20} />
              ) : (
                <Sparkles size={20} />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-mono uppercase tracking-wider text-emerald-300">
                {celebrationToast.isMilestone
                  ? "Milestone Unlocked"
                  : "Task Completed"}
              </p>
              <p className="text-sm font-semibold text-white truncate">
                {celebrationToast.title}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                {celebrationToast.message}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}