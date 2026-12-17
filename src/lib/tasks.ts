// 待办任务的纯函数工具：日期、智能清单筛选、快速添加解析、显示文案。

import type { Task, TaskPriority } from "./types";

export const DEFAULT_LIST = "Inbox";

/** 本地日期 → "YYYY-MM-DD"。 */
export function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayYMD(): string {
  return ymd(new Date());
}

export function addDaysYMD(v: string, n: number): string {
  const [y, m, d] = v.split("-").map(Number);
  return ymd(new Date(y, m - 1, d + n));
}

export type SmartList = "today" | "week" | "inbox" | "all" | "completed";

export const SMART_LISTS: { id: SmartList; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "Next 7 Days" },
  { id: "inbox", label: "Inbox" },
  { id: "all", label: "All" },
  { id: "completed", label: "Completed" },
];

/** 用户自建的清单名（按出现顺序去重，Inbox 不算）。 */
export function userLists(tasks: Task[], extra: string[] = []): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of [...tasks.map((t) => t.list), ...extra]) {
    const n = name.trim();
    if (!n || n === DEFAULT_LIST || seen.has(n)) continue;
    seen.add(n);
    out.push(n);
  }
  return out;
}

export function isOverdue(t: Task, today = todayYMD()): boolean {
  return !t.completed && !!t.dueDate && t.dueDate < today;
}

/** 某个智能清单或自建清单下应显示的任务（未排序）。 */
export function filterTasks(tasks: Task[], view: string): Task[] {
  const today = todayYMD();
  const weekEnd = addDaysYMD(today, 6);
  switch (view) {
    case "today":
      return tasks.filter((t) => t.dueDate !== null && t.dueDate <= today && (!t.completed || t.dueDate === today));
    case "week":
      return tasks.filter((t) => t.dueDate !== null && t.dueDate <= weekEnd && (!t.completed || t.dueDate >= today));
    case "inbox":
      return tasks.filter((t) => t.list === DEFAULT_LIST);
    case "all":
      return tasks;
    case "completed":
      return tasks.filter((t) => t.completed);
    default:
      return tasks.filter((t) => t.list === view);
  }
}

/** 未完成：按截止日期 → 时间 → 优先级 → 创建时间排序；无日期的排最后。 */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const da = a.dueDate ?? "9999-99-99";
    const db = b.dueDate ?? "9999-99-99";
    if (da !== db) return da < db ? -1 : 1;
    const ta = a.dueTime ?? "99:99";
    const tb = b.dueTime ?? "99:99";
    if (ta !== tb) return ta < tb ? -1 : 1;
    if (a.priority !== b.priority) return b.priority - a.priority;
    return a.createdAt < b.createdAt ? -1 : 1;
  });
}

export interface TaskGroup {
  key: string;
  label: string;
  tone: "danger" | "normal" | "muted";
  tasks: Task[];
}

/** 把一个视图里的任务分成「已逾期 / 今天 / 明天 / 以后 / 无日期 / 已完成」几组。 */
export function groupTasks(tasks: Task[], view: string): TaskGroup[] {
  const today = todayYMD();
  const tomorrow = addDaysYMD(today, 1);
  const open = sortTasks(tasks.filter((t) => !t.completed));
  const done = [...tasks.filter((t) => t.completed)].sort((a, b) =>
    (b.completedAt ?? "") < (a.completedAt ?? "") ? -1 : 1
  );
  if (view === "completed") return done.length ? [{ key: "done", label: "Completed", tone: "muted", tasks: done }] : [];

  const groups: TaskGroup[] = [
    { key: "overdue", label: "Overdue", tone: "danger", tasks: open.filter((t) => t.dueDate && t.dueDate < today) },
    { key: "today", label: "Today", tone: "normal", tasks: open.filter((t) => t.dueDate === today) },
    { key: "tomorrow", label: "Tomorrow", tone: "normal", tasks: open.filter((t) => t.dueDate === tomorrow) },
    { key: "later", label: "Later", tone: "normal", tasks: open.filter((t) => t.dueDate && t.dueDate > tomorrow) },
    { key: "nodate", label: "No date", tone: "normal", tasks: open.filter((t) => !t.dueDate) },
    { key: "done", label: "Completed", tone: "muted", tasks: done },
  ];
  return groups.filter((g) => g.tasks.length > 0);
}

/** 截止时间的简短显示："Today 9:00 AM"、"Tomorrow"、"Dec 20"、"Yesterday"。 */
export function dueLabel(t: Pick<Task, "dueDate" | "dueTime">): string {
  if (!t.dueDate) return "";
  const today = todayYMD();
  let day: string;
  if (t.dueDate === today) day = "Today";
  else if (t.dueDate === addDaysYMD(today, 1)) day = "Tomorrow";
  else if (t.dueDate === addDaysYMD(today, -1)) day = "Yesterday";
  else {
    const [y, m, d] = t.dueDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    day = date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      ...(y !== new Date().getFullYear() ? { year: "numeric" } : {}),
    });
  }
  if (!t.dueTime) return day;
  const [hh, mm] = t.dueTime.split(":").map(Number);
  const time = new Date(2000, 0, 1, hh, mm).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${day} ${time}`;
}

export const PRIORITY_META: Record<TaskPriority, { label: string; color: string }> = {
  0: { label: "None", color: "#B8BDC7" },
  1: { label: "Low", color: "#4772FA" },
  2: { label: "Medium", color: "#F5A623" },
  3: { label: "High", color: "#E5484D" },
};

const LIST_COLORS = ["#4772FA", "#22A06B", "#F5A623", "#A855F7", "#E5484D", "#0EA5E9", "#EC4899"];

/** 清单名 → 固定颜色（同名永远同色）。 */
export function listColor(name: string): string {
  if (name === DEFAULT_LIST) return "#8A8F99";
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return LIST_COLORS[h % LIST_COLORS.length];
}

export interface QuickAddResult {
  title: string;
  list?: string;
  priority?: TaskPriority;
  dueDate?: string | null;
  dueTime?: string | null;
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/**
 * 快速添加里的简单语法（和 TickTick 类似）：
 *   #清单名   → 放进该清单（清单名不能有空格，用 - 连接）
 *   !high / !med / !low（或 !1 !2 !3）→ 优先级
 *   today / tomorrow / tmr / mon…sun / next week → 截止日期
 *   9am / 9:30pm / 14:00 → 截止时间（没写日期就默认今天）
 */
export function parseQuickAdd(input: string): QuickAddResult {
  let text = ` ${input.trim()} `;
  const out: QuickAddResult = { title: "" };

  text = text.replace(/\s#([^\s#!]+)/, (_, name: string) => {
    out.list = name.replace(/-/g, " ");
    return " ";
  });

  text = text.replace(/\s!(high|h|3|medium|med|m|2|low|l|1)\b/i, (_, p: string) => {
    const k = p.toLowerCase();
    out.priority = k.startsWith("h") || k === "3" ? 3 : k.startsWith("m") || k === "2" ? 2 : 1;
    return " ";
  });

  const today = todayYMD();
  text = text.replace(/\s(today|tonight|tomorrow|tmr|next week|(?:this |next )?(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*)\b/i, (m, w: string) => {
    const k = w.toLowerCase();
    if (k === "today" || k === "tonight") out.dueDate = today;
    else if (k === "tomorrow" || k === "tmr") out.dueDate = addDaysYMD(today, 1);
    else if (k === "next week") out.dueDate = addDaysYMD(today, 7);
    else {
      const name = k.replace(/^(this|next) /, "");
      const idx = WEEKDAYS.findIndex((d) => d.startsWith(name.slice(0, 3)));
      if (idx < 0) return m;
      const now = new Date().getDay();
      let delta = (idx - now + 7) % 7;
      if (delta === 0 || k.startsWith("next ")) delta += 7;
      out.dueDate = addDaysYMD(today, delta);
    }
    return " ";
  });

  text = text.replace(/\s(?:at\s)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b|\s(?:at\s)?([01]?\d|2[0-3]):([0-5]\d)\b/i, (m, h12, m12, ap, h24, m24) => {
    let h: number;
    let min: number;
    if (ap) {
      h = Number(h12) % 12 + (ap.toLowerCase() === "pm" ? 12 : 0);
      min = Number(m12 ?? 0);
      if (Number(h12) > 12) return m;
    } else {
      h = Number(h24);
      min = Number(m24);
    }
    out.dueTime = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    if (!out.dueDate) out.dueDate = today;
    return " ";
  });

  out.title = text.replace(/\s+/g, " ").trim();
  return out;
}
