"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/lib/store";
import {
  IconBell,
  IconCalendar,
  IconHome,
  IconImport,
  IconMore,
  IconNotes,
  IconSettings,
  IconTasks,
} from "./Icons";

type NavItem = { href: string; label: string; short: string; Icon: (p: { size?: number }) => JSX.Element };

const MAIN: NavItem[] = [
  { href: "/", label: "Today", short: "Today", Icon: IconHome },
  { href: "/tasks", label: "Tasks", short: "Tasks", Icon: IconTasks },
  { href: "/calendar", label: "Calendar", short: "Calendar", Icon: IconCalendar },
  { href: "/notes", label: "Notes", short: "Notes", Icon: IconNotes },
  { href: "/reminders", label: "Reminders", short: "Alerts", Icon: IconBell },
];
const SECONDARY: NavItem[] = [
  { href: "/import", label: "Import/Export", short: "Import", Icon: IconImport },
  { href: "/settings", label: "Settings", short: "Settings", Icon: IconSettings },
];

// 手机底栏放 4 个主功能 + 「更多」，其余收进「更多」面板，避免 7 个图标挤在一行。
const MOBILE_TABS = MAIN.slice(0, 4);
const MOBILE_MORE = [MAIN[4], ...SECONDARY];

export function Sidebar() {
  const pathname = usePathname();
  const { state } = useStore();
  const [moreOpen, setMoreOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const moreActive = MOBILE_MORE.some((i) => isActive(i.href));
  const initial = (state.account?.name || state.account?.email || "?").trim().charAt(0).toUpperCase();

  const railLink = (item: NavItem) => {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        title={item.label}
        aria-current={active ? "page" : undefined}
        className={`group w-[60px] flex flex-col items-center gap-1 py-2 rounded-xl text-[11px] font-medium ${
          active ? "text-brand-600" : "text-slate-500 hover:text-slate-800"
        }`}
      >
        <span
          className={`w-10 h-9 rounded-xl flex items-center justify-center ${
            active ? "bg-brand-100" : "group-hover:bg-slate-200/70"
          }`}
        >
          <item.Icon size={21} />
        </span>
        {item.short}
      </Link>
    );
  };

  return (
    <>
      {/* 桌面：TickTick 式窄图标栏 */}
      <aside className="hidden md:flex w-[76px] shrink-0 flex-col items-center gap-1 py-4 bg-[#F2F3F6] border-r border-slate-200">
        <Link
          href="/"
          aria-label="OptiDoerApp home"
          className="w-9 h-9 mb-4 rounded-[10px] bg-brand-500 text-white flex items-center justify-center font-bold text-base"
        >
          O
        </Link>
        {MAIN.map(railLink)}
        <div className="flex-1" />
        {SECONDARY.map(railLink)}
        {state.account && (
          <Link
            href="/settings"
            title={`${state.account.name || state.account.email}${
              state.account.subscribed ? ` · ${state.account.plan === "tier2" ? "AI Plan" : "Standard Plan"}` : ""
            }`}
            aria-label="Account settings"
            className="mt-2 w-8 h-8 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center text-sm font-semibold"
          >
            {initial}
          </Link>
        )}
      </aside>

      {/* 手机：底部标签栏 */}
      <nav
        aria-label="Main"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 grid grid-cols-5 pb-[env(safe-area-inset-bottom)]"
      >
        {MOBILE_TABS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={() => {
                // 手机上点已经激活的 Calendar 标签：回到纯网格视图（收起 WeekAgenda）。
                // CalendarPage 监听这个事件并把 selectedDay 清掉。
                if (item.href === "/calendar" && active) {
                  window.dispatchEvent(new Event("calendar:reset"));
                }
              }}
              className={`flex flex-col items-center justify-center gap-0.5 h-14 text-[11px] font-medium ${
                active ? "text-brand-600" : "text-slate-500"
              }`}
            >
              <item.Icon size={23} />
              {item.short}
            </Link>
          );
        })}
        <button
          onClick={() => setMoreOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 h-14 text-[11px] font-medium ${
            moreActive ? "text-brand-600" : "text-slate-500"
          }`}
        >
          <IconMore size={23} />
          More
        </button>
      </nav>

      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <button aria-label="Close" className="absolute inset-0 bg-black/30 od-overlay-in" onClick={() => setMoreOpen(false)} />
          <div className="relative bg-white rounded-t-2xl px-3 pt-3 pb-[calc(16px+env(safe-area-inset-bottom))] od-fade-in">
            <div className="mx-auto w-10 h-1 rounded-full bg-slate-200 mb-3" />
            {state.account && (
              <div className="flex items-center gap-3 px-3 pb-3 mb-1 border-b border-slate-100">
                <span className="w-9 h-9 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center font-semibold">
                  {initial}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{state.account.name || "Your account"}</div>
                  <div className="text-xs text-slate-500 truncate">{state.account.email}</div>
                </div>
              </div>
            )}
            {MOBILE_MORE.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMoreOpen(false)}
                className={`flex items-center gap-3 h-12 px-3 rounded-xl text-[15px] ${
                  isActive(item.href) ? "bg-brand-50 text-brand-700 font-semibold" : "text-slate-800"
                }`}
              >
                <item.Icon size={21} />
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
