"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { eventsOnDay, upcomingReminders } from "@/lib/reminders";
import { fmtTime, fmtDateTime, startOfDay, addDays } from "@/lib/date";
import { baseEventId, expandEventsInRange } from "@/lib/recurrence";
import { eventPillClasses } from "@/lib/eventColors";
import { PRIORITY_META, dueLabel, filterTasks, isOverdue, parseQuickAdd, sortTasks, todayYMD } from "@/lib/tasks";
import { IconChevronRight, IconPlus } from "@/components/Icons";

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function CardHeader({ title, href, linkText }: { title: string; href: string; linkText: string }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
      <Link href={href} className="flex items-center gap-0.5 text-sm text-brand-600 hover:text-brand-700">
        {linkText}
        <IconChevronRight size={14} />
      </Link>
    </div>
  );
}

export default function TodayPage() {
  const { state, addTask, updateTask } = useStore();
  const [draft, setDraft] = useState("");
  const today = new Date();
  const todayStart = startOfDay(today);
  const todayEvents = eventsOnDay(
    expandEventsInRange(state.events, todayStart, new Date(addDays(todayStart, 1).getTime() - 1)),
    today
  );
  const reminders = upcomingReminders(state).slice(0, 5);
  const recentNotes = state.notes.filter((n) => !n.archived).slice(0, 4);
  const todayTasks = sortTasks(filterTasks(state.tasks, "today").filter((t) => !t.completed));
  const doneToday = state.tasks.filter((t) => t.completed && t.completedAt && startOfDay(new Date(t.completedAt)).getTime() === todayStart.getTime()).length;
  const firstName = (state.account?.name || "").split(" ")[0];

  const add = () => {
    const p = parseQuickAdd(draft);
    if (!p.title) return;
    addTask({ title: p.title, list: p.list, priority: p.priority ?? 0, dueDate: p.dueDate ?? todayYMD(), dueTime: p.dueTime ?? null });
    setDraft("");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-5 sm:py-8 space-y-5">
      <header>
        <p className="text-sm text-slate-500">
          {today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        </p>
        <h1 className="text-[26px] font-bold text-slate-900 mt-0.5">
          {greeting(today)}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <div className="flex flex-wrap gap-2 mt-3 text-xs">
          <span className="rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-700">
            <b className="text-slate-900">{todayTasks.length}</b> task{todayTasks.length === 1 ? "" : "s"} left
          </span>
          <span className="rounded-full bg-white border border-slate-200 px-3 py-1 text-slate-700">
            <b className="text-slate-900">{todayEvents.length}</b> event{todayEvents.length === 1 ? "" : "s"}
          </span>
          {doneToday > 0 && (
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-emerald-800">
              <b>{doneToday}</b> done today
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-5 items-start">
        {/* 今日任务 */}
        <section className="min-w-0 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <CardHeader title="Today's tasks" href="/tasks" linkText="All tasks" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
            className="flex items-center gap-2 h-10 rounded-xl bg-slate-50 border border-slate-200 px-3 focus-within:border-brand-400 focus-within:bg-white"
          >
            <IconPlus size={16} className="text-brand-500 shrink-0" />
            <label htmlFor="today-add" className="sr-only">
              Add a task for today
            </label>
            <input
              id="today-add"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add a task for today"
              className="flex-1 min-w-0 bg-transparent outline-none text-sm placeholder:text-slate-500"
            />
          </form>
          {todayTasks.length === 0 ? (
            <p className="text-slate-500 text-sm mt-4">All clear for today.</p>
          ) : (
            <ul className="mt-2">
              {todayTasks.slice(0, 8).map((t) => {
                const color = PRIORITY_META[t.priority].color;
                return (
                  <li key={t.id} className="flex items-center gap-3 min-h-[44px] border-b border-slate-100 last:border-b-0">
                    <button
                      onClick={() => updateTask(t.id, { completed: true })}
                      aria-label={`Mark done: ${t.title}`}
                      className="w-[18px] h-[18px] rounded-[6px] border-2 shrink-0"
                      style={{ borderColor: color, background: t.priority ? `${color}14` : "#fff" }}
                    />
                    <Link href="/tasks" className="flex-1 min-w-0 truncate text-sm text-slate-900">
                      {t.title}
                    </Link>
                    <span className={`text-xs shrink-0 ${isOverdue(t) ? "text-red-600" : "text-slate-500"}`}>{dueLabel(t)}</span>
                  </li>
                );
              })}
              {todayTasks.length > 8 && (
                <li className="pt-2 text-sm">
                  <Link href="/tasks" className="text-brand-600">
                    +{todayTasks.length - 8} more
                  </Link>
                </li>
              )}
            </ul>
          )}
        </section>

        {/* 今日日程 */}
        <section className="min-w-0 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <CardHeader title="Schedule" href="/calendar" linkText="Calendar" />
          {todayEvents.length === 0 ? (
            <p className="text-slate-500 text-sm">Nothing on today. Try &ldquo;AI create&rdquo; in the calendar.</p>
          ) : (
            <ul className="space-y-2">
              {todayEvents.map((ev) => (
                <li key={ev.id}>
                  <Link href={`/calendar?event=${baseEventId(ev.id)}`} className="flex items-stretch gap-3 group">
                    <span className="w-16 shrink-0 text-xs text-slate-500 pt-2.5">
                      {ev.allDay ? "All day" : fmtTime(new Date(ev.start))}
                    </span>
                    <span className={`flex-1 min-w-0 rounded-xl px-3 py-2 ${eventPillClasses(ev)}`}>
                      <span className="flex items-center gap-2">
                        <span className={`truncate text-sm font-medium ${ev.completed ? "line-through" : ""}`}>
                          {ev.title}
                        </span>
                        {ev.source === "ai" && (
                          <span className="text-[10px] font-bold rounded bg-brand-100 text-brand-700 px-1.5 py-0.5">AI</span>
                        )}
                      </span>
                      {ev.location && <span className="block truncate text-xs opacity-80">{ev.location}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 提醒 */}
        <section className="min-w-0 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <CardHeader title="Upcoming reminders" href="/reminders" linkText="All" />
          {reminders.length === 0 ? (
            <p className="text-slate-500 text-sm">No reminders yet.</p>
          ) : (
            <ul>
              {reminders.map((r) => (
                <li key={r.id} className="border-b border-slate-100 last:border-b-0">
                  <Link
                    href={r.kind === "event" ? `/calendar?event=${r.sourceId}` : `/notes?note=${r.sourceId}`}
                    className="flex items-center gap-3 py-2.5"
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${r.kind === "event" ? "bg-brand-500" : "bg-amber-500"}`} />
                    <span className="flex-1 min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-900">{r.title}</span>
                      <span className="block text-xs text-slate-500">
                        {fmtDateTime(r.at)} · {r.offsetLabel}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 最近笔记 */}
        <section className="min-w-0 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          <CardHeader title="Recent notes" href="/notes" linkText="All" />
          {recentNotes.length === 0 ? (
            <p className="text-slate-500 text-sm">No notes yet.</p>
          ) : (
            <ul className="grid sm:grid-cols-2 gap-2">
              {recentNotes.map((n) => (
                <li key={n.id}>
                  <Link
                    href={`/notes?note=${n.id}`}
                    className="block rounded-xl border border-slate-200 px-3 py-2.5 hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <span className="block truncate text-sm font-medium text-slate-900">{n.title || "(untitled)"}</span>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      {new Date(n.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
