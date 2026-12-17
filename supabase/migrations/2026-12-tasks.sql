-- OptiDoerApp — 新增「待办任务」表（TickTick 风格的 To-do）。
-- 在 Supabase 控制台 → SQL Editor 里粘贴整个文件并运行一次即可。可以重复运行，不会出错。

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  notes text not null default '',
  list text not null default 'Inbox',
  priority smallint not null default 0 check (priority between 0 and 3),
  due_date date,
  due_time time,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

drop policy if exists "用户可管理自己的任务" on public.tasks;
create policy "用户可管理自己的任务" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists tasks_user_id_idx on public.tasks(user_id);

grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.tasks to service_role;
