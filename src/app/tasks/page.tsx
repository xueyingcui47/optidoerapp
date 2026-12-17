"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import type { Task, TaskPriority } from "@/lib/types";
import {
  DEFAULT_LIST,
  PRIORITY_META,
  SMART_LISTS,
  dueLabel,
  filterTasks,
  groupTasks,
  isOverdue,
  listColor,
  parseQuickAdd,
  todayYMD,
  userLists,
  type SmartList,
} from "@/lib/tasks";
import {
  IconAll,
  IconCheckCircle,
  IconChevronDown,
  IconFlag,
  IconInbox,
  IconPlus,
  IconSun,
  IconTrash,
  IconWeek,
  IconX,
} from "@/components/Icons";

const EXTRA_LISTS_KEY = "optidoerapp.taskLists.v1";

const SMART_ICON: Record<SmartList, (p: { size?: number; className?: string }) => JSX.Element> = {
  today: IconSun,
  week: IconWeek,
  inbox: IconInbox,
  all: IconAll,
  completed: IconCheckCircle,
};

function viewLabel(view: string) {
  return SMART_LISTS.find((s) => s.id === view)?.label ?? view;
}

export default function TasksPage() {
  const { state, addTask, updateTask, deleteTask } = useStore();
  const tasks = state.tasks;

  const [view, setView] = useState<string>("today");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [extraLists, setExtraLists] = useState<string[]>([]);
  const [listsOpen, setListsOpen] = useState(false); // 手机：清单选择面板
  const [mobileAdd, setMobileAdd] = useState(false); // 手机：底部快速添加栏
  const [newList, setNewList] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({ done: true });
  const desktopInput = useRef<HTMLInputElement>(null);
  const mobileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(EXTRA_LISTS_KEY);
      if (raw) setExtraLists(JSON.parse(raw));
    } catch {}
  }, []);
  const saveExtraLists = (next: string[]) => {
    setExtraLists(next);
    try {
      window.localStorage.setItem(EXTRA_LISTS_KEY, JSON.stringify(next));
    } catch {}
  };

  const lists = useMemo(() => userLists(tasks, extraLists), [tasks, extraLists]);
  const visible = useMemo(() => filterTasks(tasks, view), [tasks, view]);
  const groups = useMemo(() => groupTasks(visible, view), [visible, view]);
  const selected = tasks.find((t) => t.id === selectedId) ?? null;
  const isUserList = !SMART_LISTS.some((s) => s.id === view);

  const openCount = (v: string) => filterTasks(tasks, v).filter((t) => !t.completed).length;

  const pickView = (v: string) => {
    setView(v);
    setSelectedId(null);
    setListsOpen(false);
  };

  const submitDraft = () => {
    const raw = draft.trim();
    if (!raw) return;
    const parsed = parseQuickAdd(raw);
    if (!parsed.title) return;
    const defaultDue = view === "today" || view === "week" ? todayYMD() : null;
    addTask({
      title: parsed.title,
      list: parsed.list ?? (isUserList ? view : DEFAULT_LIST),
      priority: parsed.priority ?? 0,
      dueDate: parsed.dueDate !== undefined ? parsed.dueDate : defaultDue,
      dueTime: parsed.dueTime ?? null,
    });
    setDraft("");
  };

  const createList = () => {
    const name = (newList ?? "").trim();
    setNewList(null);
    if (!name || name === DEFAULT_LIST) return;
    if (!lists.includes(name)) saveExtraLists([...extraLists, name]);
    pickView(name);
  };

  const removeEmptyList = (name: string) => {
    saveExtraLists(extraLists.filter((l) => l !== name));
    if (view === name) pickView("inbox");
  };

  const navButton = (id: string, label: string, icon: React.ReactNode, count: number | null) => {
    const active = view === id;
    return (
      <button
        key={id}
        onClick={() => pickView(id)}
        className={`w-full flex items-center gap-3 h-10 px-3 rounded-lg text-sm text-left ${
          active ? "bg-brand-50 text-brand-700 font-semibold" : "text-slate-700 hover:bg-slate-100"
        }`}
      >
        <span className="w-5 flex justify-center shrink-0">{icon}</span>
        <span className="flex-1 truncate">{label}</span>
        {count ? <span className="text-xs text-slate-500">{count}</span> : null}
      </button>
    );
  };

  const listsPanel = (
    <div className="flex flex-col gap-0.5">
      {SMART_LISTS.map((s) => {
        const Icon = SMART_ICON[s.id];
        return navButton(s.id, s.label, <Icon size={18} />, s.id === "completed" ? null : openCount(s.id));
      })}
      <div className="flex items-center justify-between px-3 pt-5 pb-1">
        <span className="text-xs font-semibold tracking-wide text-slate-500">LISTS</span>
      </div>
      {lists.map((name) =>
        navButton(
          name,
          name,
          <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: listColor(name) }} />,
          openCount(name)
        )
      )}
      {newList === null ? (
        <button
          onClick={() => setNewList("")}
          className="w-full flex items-center gap-3 h-10 px-3 rounded-lg text-sm text-slate-500 hover:bg-slate-100"
        >
          <span className="w-5 flex justify-center">
            <IconPlus size={16} />
          </span>
          Add list
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createList();
          }}
          className="px-1 pt-1"
        >
          <label className="sr-only" htmlFor="new-list">
            New list name
          </label>
          <input
            id="new-list"
            autoFocus
            value={newList}
            onChange={(e) => setNewList(e.target.value)}
            onBlur={createList}
            placeholder="List name, then Enter"
            className="w-full h-10 rounded-lg border border-brand-300 px-3 text-sm outline-none focus:ring-2 focus:ring-brand-100"
          />
        </form>
      )}
    </div>
  );

  const emptyText =
    view === "completed"
      ? "Nothing completed yet."
      : view === "today"
      ? "Nothing due today. Enjoy it — or add a task above."
      : "No tasks here yet.";

  const quickAddPlaceholder = `Add a task to "${viewLabel(view)}"  ·  try: tomorrow 3pm !high #Work`;

  return (
    <div className="flex h-full min-h-0">
      {/* ── 桌面：清单面板 ── */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-slate-200 bg-slate-50/70 px-2 py-4 overflow-y-auto">
        {listsPanel}
      </aside>

      {/* ── 任务列表 ── */}
      <section className="flex-1 min-w-0 flex flex-col md:bg-white">
        <header className="flex items-center gap-2 px-4 md:px-8 pt-4 md:pt-6 pb-2">
          {/* 手机上点标题打开清单选择 */}
          <button
            onClick={() => setListsOpen(true)}
            className="md:hidden flex items-center gap-1 text-[22px] font-bold text-slate-900"
            aria-label={`Current list: ${viewLabel(view)}. Change list`}
          >
            {viewLabel(view)}
            <IconChevronDown size={18} className="text-slate-500" />
          </button>
          <h1 className="hidden md:block text-[22px] font-bold text-slate-900">{viewLabel(view)}</h1>
          {view === "today" && (
            <span className="text-sm text-slate-500 ml-1">
              {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
            </span>
          )}
          <div className="flex-1" />
          {isUserList && extraLists.includes(view) && visible.length === 0 && (
            <button onClick={() => removeEmptyList(view)} className="text-xs text-slate-500 hover:text-red-600">
              Delete list
            </button>
          )}
        </header>

        {/* 桌面快速添加 */}
        {view !== "completed" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitDraft();
            }}
            className="hidden md:flex mx-8 mt-2 items-center gap-3 h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 focus-within:border-brand-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-100"
          >
            <IconPlus size={18} className="text-brand-500 shrink-0" />
            <label htmlFor="quick-add" className="sr-only">
              Add a task
            </label>
            <input
              id="quick-add"
              ref={desktopInput}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={quickAddPlaceholder}
              className="flex-1 min-w-0 bg-transparent outline-none text-sm text-slate-900 placeholder:text-slate-500"
            />
            <kbd className="text-[11px] text-slate-500 border border-slate-200 rounded px-1.5 py-0.5 font-sans">Enter</kbd>
          </form>
        )}

        <div className="flex-1 overflow-y-auto px-3 md:px-8 pb-36 md:pb-10 pt-2">
          {groups.length === 0 ? (
            <div className="text-center text-slate-500 text-sm mt-16">{emptyText}</div>
          ) : (
            groups.map((g) => {
              const isCollapsed = collapsed[g.key] && view !== "completed";
              return (
                <div key={g.key} className="mt-4">
                  <button
                    onClick={() => setCollapsed((c) => ({ ...c, [g.key]: !c[g.key] }))}
                    className="flex items-center gap-1.5 px-1 py-1 text-[13px] font-semibold"
                    aria-expanded={!isCollapsed}
                  >
                    <IconChevronDown
                      size={14}
                      className={`text-slate-400 transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                    />
                    <span className={g.tone === "danger" ? "text-red-600" : g.tone === "muted" ? "text-slate-500" : "text-slate-800"}>
                      {g.label}
                    </span>
                    <span className="text-slate-500 font-normal">{g.tasks.length}</span>
                  </button>
                  {!isCollapsed && (
                    <ul className="md:rounded-none rounded-2xl bg-white md:bg-transparent overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.05)] md:shadow-none">
                      {g.tasks.map((t) => (
                        <TaskRow
                          key={t.id}
                          task={t}
                          showList={!isUserList || view !== t.list}
                          selected={t.id === selectedId}
                          onToggle={() => updateTask(t.id, { completed: !t.completed })}
                          onOpen={() => setSelectedId(t.id)}
                        />
                      ))}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* ── 桌面：任务详情 ── */}
      {selected && (
        <aside className="hidden md:flex w-80 lg:w-96 shrink-0 border-l border-slate-200 bg-white flex-col od-fade-in">
          <TaskDetail
            key={selected.id}
            task={selected}
            lists={lists}
            onChange={(patch) => updateTask(selected.id, patch)}
            onDelete={() => {
              deleteTask(selected.id);
              setSelectedId(null);
            }}
            onClose={() => setSelectedId(null)}
          />
        </aside>
      )}

      {/* ── 手机：悬浮添加按钮 + 底部输入栏 ── */}
      {view !== "completed" && !mobileAdd && (
        <button
          onClick={() => {
            setMobileAdd(true);
            setTimeout(() => mobileInput.current?.focus(), 30);
          }}
          aria-label="Add task"
          className="md:hidden fixed right-5 bottom-[calc(84px+env(safe-area-inset-bottom))] z-30 w-14 h-14 rounded-full bg-brand-500 text-white shadow-[0_8px_20px_rgba(71,114,250,0.45)] flex items-center justify-center"
        >
          <IconPlus size={26} />
        </button>
      )}
      {mobileAdd && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <button aria-label="Close" className="absolute inset-0 bg-black/30 od-overlay-in" onClick={() => setMobileAdd(false)} />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitDraft();
            }}
            className="relative bg-white rounded-t-2xl p-4 pb-[calc(16px+env(safe-area-inset-bottom))] od-fade-in"
          >
            <label htmlFor="quick-add-m" className="sr-only">
              Add a task
            </label>
            <input
              id="quick-add-m"
              ref={mobileInput}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="What would you like to do?"
              className="w-full h-11 text-base outline-none placeholder:text-slate-500"
            />
            <div className="flex items-center gap-2 mt-2 text-xs text-slate-500">
              <span className="flex-1">
                Tip: <b>tomorrow 3pm</b>, <b>!high</b>, <b>#List</b>
              </span>
              <button
                type="submit"
                disabled={!draft.trim()}
                className="h-10 px-5 rounded-full bg-brand-500 text-white text-sm font-semibold disabled:opacity-40"
              >
                Add
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── 手机：清单选择面板 ── */}
      {listsOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <button aria-label="Close" className="absolute inset-0 bg-black/30 od-overlay-in" onClick={() => setListsOpen(false)} />
          <div className="relative bg-white rounded-t-2xl px-3 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] max-h-[80vh] overflow-y-auto od-fade-in">
            <div className="mx-auto w-10 h-1 rounded-full bg-slate-200 mb-3" />
            {listsPanel}
          </div>
        </div>
      )}

      {/* ── 手机：任务详情面板 ── */}
      {selected && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <button aria-label="Close" className="absolute inset-0 bg-black/30 od-overlay-in" onClick={() => setSelectedId(null)} />
          <div className="relative bg-white rounded-t-2xl max-h-[88vh] flex flex-col od-fade-in pb-[env(safe-area-inset-bottom)]">
            <TaskDetail
              key={selected.id}
              task={selected}
              lists={lists}
              onChange={(patch) => updateTask(selected.id, patch)}
              onDelete={() => {
                deleteTask(selected.id);
                setSelectedId(null);
              }}
              onClose={() => setSelectedId(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function Checkbox({ task, onToggle, size }: { task: Task; onToggle: () => void; size: "sm" | "lg" }) {
  const color = PRIORITY_META[task.priority].color;
  const dim = size === "lg" ? "w-[22px] h-[22px]" : "w-[18px] h-[18px]";
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={task.completed ? `Mark not done: ${task.title}` : `Mark done: ${task.title}`}
      aria-pressed={task.completed}
      className={`${dim} shrink-0 rounded-[6px] border-2 flex items-center justify-center`}
      style={{
        borderColor: task.completed ? "#B5BAC4" : color,
        background: task.completed ? "#B5BAC4" : task.priority ? `${color}14` : "#fff",
      }}
    >
      {task.completed && (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12l5 5 9-10" />
        </svg>
      )}
    </button>
  );
}

function TaskRow({
  task,
  showList,
  selected,
  onToggle,
  onOpen,
}: {
  task: Task;
  showList: boolean;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
}) {
  const due = dueLabel(task);
  const overdue = isOverdue(task);
  return (
    <li
      onClick={onOpen}
      className={`group flex items-center gap-3 cursor-pointer border-b border-slate-100 last:border-b-0 md:last:border-b px-3 md:px-2 min-h-[56px] md:min-h-[44px] md:rounded-lg ${
        selected ? "md:bg-brand-50" : "md:hover:bg-slate-50"
      }`}
    >
      <span className="md:hidden">
        <Checkbox task={task} onToggle={onToggle} size="lg" />
      </span>
      <span className="hidden md:inline-flex">
        <Checkbox task={task} onToggle={onToggle} size="sm" />
      </span>
      <div className="flex-1 min-w-0 py-2 md:py-0 md:flex md:items-center md:gap-3">
        <div
          className={`truncate text-[15px] md:text-sm md:flex-1 ${
            task.completed ? "text-slate-500 line-through" : "text-slate-900"
          }`}
        >
          {task.title}
        </div>
        {/* 手机：第二行小字；桌面：右侧标签 */}
        <div className="md:hidden text-xs mt-0.5 flex gap-1.5 text-slate-500">
          {showList && <span>{task.list}</span>}
          {showList && due && <span>·</span>}
          {due && <span className={overdue ? "text-red-600" : ""}>{due}</span>}
        </div>
        {showList && (
          <span className="hidden md:inline text-xs text-slate-600 bg-slate-100 rounded-md px-2 py-0.5 shrink-0">
            {task.list}
          </span>
        )}
        <span className={`hidden md:inline text-xs w-28 text-right shrink-0 ${overdue ? "text-red-600" : "text-slate-500"}`}>
          {due}
        </span>
      </div>
      <span className="md:hidden w-2 h-2 rounded-[3px] shrink-0" style={{ background: listColor(task.list) }} />
    </li>
  );
}

function TaskDetail({
  task,
  lists,
  onChange,
  onDelete,
  onClose,
}: {
  task: Task;
  lists: string[];
  onChange: (patch: Partial<Task>) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [customList, setCustomList] = useState<string | null>(null);
  const allLists = [DEFAULT_LIST, ...lists.filter((l) => l !== DEFAULT_LIST)];
  if (!allLists.includes(task.list)) allLists.push(task.list);

  const commitTitle = () => {
    const t = title.trim();
    if (t && t !== task.title) onChange({ title: t });
    else setTitle(task.title);
  };
  const commitNotes = () => {
    if (notes !== task.notes) onChange({ notes });
  };

  return (
    <>
      <div className="flex items-center gap-3 px-5 h-14 border-b border-slate-100 shrink-0">
        <Checkbox task={task} onToggle={() => onChange({ completed: !task.completed })} size="lg" />
        <span className={`text-sm ${isOverdue(task) ? "text-red-600" : "text-slate-500"}`}>
          {task.completed ? "Completed" : dueLabel(task) || "No date"}
        </span>
        <div className="flex-1" />
        <button onClick={onClose} aria-label="Close details" className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100">
          <IconX size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        <div>
          <label htmlFor="task-title" className="sr-only">
            Title
          </label>
          <input
            id="task-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="w-full text-lg font-semibold text-slate-900 outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="task-date" className="block text-xs font-medium text-slate-500 mb-1">
              Date
            </label>
            <input
              id="task-date"
              type="date"
              value={task.dueDate ?? ""}
              onChange={(e) => onChange({ dueDate: e.target.value || null, ...(e.target.value ? {} : { dueTime: null }) })}
              className="w-full h-10 rounded-lg border border-slate-200 px-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="task-time" className="block text-xs font-medium text-slate-500 mb-1">
              Time
            </label>
            <input
              id="task-time"
              type="time"
              value={task.dueTime ?? ""}
              onChange={(e) =>
                onChange({ dueTime: e.target.value || null, ...(task.dueDate || !e.target.value ? {} : { dueDate: todayYMD() }) })
              }
              className="w-full h-10 rounded-lg border border-slate-200 px-2 text-sm"
            />
          </div>
        </div>

        <fieldset>
          <legend className="block text-xs font-medium text-slate-500 mb-1">Priority</legend>
          <div className="grid grid-cols-4 gap-2">
            {([3, 2, 1, 0] as TaskPriority[]).map((p) => {
              const meta = PRIORITY_META[p];
              const on = task.priority === p;
              return (
                <button
                  key={p}
                  onClick={() => onChange({ priority: p })}
                  aria-pressed={on}
                  className={`h-10 rounded-lg border text-xs font-medium flex items-center justify-center gap-1 ${
                    on ? "border-transparent text-slate-900" : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                  style={on ? { background: `${meta.color}1A`, boxShadow: `0 0 0 2px ${meta.color}` } : undefined}
                >
                  <span style={{ color: meta.color }} className="flex">
                    <IconFlag size={14} />
                  </span>
                  {meta.label}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="task-list" className="block text-xs font-medium text-slate-500 mb-1">
            List
          </label>
          {customList === null ? (
            <select
              id="task-list"
              value={task.list}
              onChange={(e) => (e.target.value === "__new" ? setCustomList("") : onChange({ list: e.target.value }))}
              className="w-full h-10 rounded-lg border border-slate-200 px-2 text-sm bg-white"
            >
              {allLists.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
              <option value="__new">+ New list…</option>
            </select>
          ) : (
            <input
              id="task-list"
              autoFocus
              value={customList}
              onChange={(e) => setCustomList(e.target.value)}
              onBlur={() => {
                if (customList.trim()) onChange({ list: customList.trim() });
                setCustomList(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              placeholder="New list name"
              className="w-full h-10 rounded-lg border border-brand-300 px-3 text-sm outline-none"
            />
          )}
        </div>

        <div>
          <label htmlFor="task-notes" className="block text-xs font-medium text-slate-500 mb-1">
            Notes
          </label>
          <textarea
            id="task-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={commitNotes}
            rows={6}
            placeholder="Add details…"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm resize-y outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <div className="flex items-center justify-between px-5 h-14 border-t border-slate-100 shrink-0 text-xs text-slate-500">
        <span>Created {new Date(task.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
        <button onClick={onDelete} className="flex items-center gap-1.5 h-9 px-3 rounded-lg text-red-600 hover:bg-red-50">
          <IconTrash size={16} />
          Delete
        </button>
      </div>
    </>
  );
}
