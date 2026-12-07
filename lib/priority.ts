export type TaskPriority = "high" | "medium" | "low";

export const TASK_PRIORITIES: readonly TaskPriority[] = [
  "high",
  "medium",
  "low",
] as const;

export const DEFAULT_TASK_PRIORITY: TaskPriority = "medium";

export function isValidTaskPriority(value: unknown): value is TaskPriority {
  return (
    typeof value === "string" &&
    (TASK_PRIORITIES as readonly string[]).includes(value)
  );
}

export function normalizeTaskPriority(value: unknown): TaskPriority {
  return isValidTaskPriority(value) ? value : DEFAULT_TASK_PRIORITY;
}
