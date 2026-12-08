---
date: 2026-12-08
---

# Supabase 存储说明

`/storage` 页面只负责保存 Supabase 项目的连接信息、测试连接是否可用。邮箱与密码等数据账号输入已移除，连接测试只验证 Project URL 与 key。下面的获取方式、安全说明、建表 SQL 与代码用法从页面中移出，集中记录在这里。

## 获取连接信息

1. 在 Supabase 控制台打开 **Project Settings → API Keys**，或进入项目 **Connect** 面板。
2. 复制 Project URL，例如 `https://your-project.supabase.co`。
3. 复制 **Publishable key**。旧项目中的 anon public key 同样可用，格式通常以 `sb_publishable_` 或 `eyJ` 开头。
4. 在 `/storage` 填入两项并保存。保存后刷新页面仍会保留，配置存放在浏览器 `localStorage` 的 `maker-space-supabase-config` 键中。

点击「测试连接」会请求 Supabase 的 `/auth/v1/health` 与一个真实的表路由，用来区分 URL 不可达、key 无效、表不存在和 `permission denied` 等情况。

## 安全说明

- 配置只保存在当前浏览器，不会上传到其他服务器。不要在公共设备上填写敏感 key。
- 只使用 Publishable key 或旧版 anon key。`secret key` 与 `service_role key` 会绕过行级安全策略（RLS），绝不能放进浏览器。
- 浏览器 `localStorage` 不加密。若需要公开部署，请按用户鉴权并改用服务端代理管理凭据。
- 下面的建表语句会给 anon 角色读取与插入权限，适合个人使用；公开站点请改为更严格的策略，避免位置数据泄露。

## 初始化打卡表

在 Supabase 控制台左侧的 **SQL Editor** 中执行以下语句：

```sql
create table fuck_timer
(
  id          bigint generated always as identity primary key,
  recorded_at timestamp with time zone default now() not null,
  location    text                                   not null,
  latitude    double precision                       not null,
  longitude   double precision                       not null
);

grant select, insert on public.fuck_timer to anon;
```

`grant` 不能省略：新建的表默认不授予 anon 角色任何权限，缺少它会在连接测试时得到 `permission denied`。

如果表启用了行级安全（RLS），还需要为 anon 角色开放读取与插入：

```sql
alter table fuck_timer enable row level security;

create policy "anon read check-ins" on fuck_timer
  for select to anon using (true);

create policy "anon insert check-ins" on fuck_timer
  for insert to anon with check (true);
```

## 在代码中使用

页面保存配置后，业务代码可以直接创建 Supabase 客户端：

```ts
import { createSupabaseClient } from '@/lib/supabase'

const supabase = createSupabaseClient()
const { data, error } = await supabase
  .from('your_table')
  .select()
```

`createSupabaseClient()` 会读取本机保存的配置；尚未保存时会抛出带提示的错误。
