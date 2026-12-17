"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { McpCategory, McpServer } from "@/lib/types";
import { mcpCategoryLabels, mcpCategoryOptions } from "@/data/mcp";
import { McpCard } from "@/components/mcp-card";

type SortKey = "recommended" | "name";

const sortLabels: Record<SortKey, string> = {
  recommended: "新手推荐优先",
  name: "按名称 A–Z",
};

function syncUrl(next: { q?: string; category?: string; free?: string; sort?: string }) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const apply = (key: string, value: string | undefined, defaults: string[]) => {
    if (!value || defaults.includes(value)) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  };
  if ("q" in next) apply("q", next.q, [""]);
  if ("category" in next) apply("category", next.category, ["all"]);
  if ("free" in next) apply("free", next.free, ["all"]);
  if ("sort" in next) apply("sort", next.sort, ["recommended"]);
  const qs = url.searchParams.toString();
  window.history.replaceState(null, "", `${url.pathname}${qs ? `?${qs}` : ""}${url.hash}`);
}

export function McpExplorer({ servers }: { servers: McpServer[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [freeOnly, setFreeOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("recommended");

  // 不用 useSearchParams：它会导致静态导出整页退出预渲染
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlCat = sp.get("category");
    const urlFree = sp.get("free");
    const urlSort = sp.get("sort");
    if (urlQ) setQ(urlQ);
    if (urlCat && mcpCategoryOptions.some((o) => o.value === urlCat)) setCategory(urlCat);
    if (urlFree === "1") setFreeOnly(true);
    if (urlSort === "name") setSort("name");
  }, []);

  const categoryOptions = useMemo(
    () => mcpCategoryOptions.filter((o) => servers.some((s) => s.category === o.value)),
    [servers],
  );

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const out = servers.filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (freeOnly && s.auth !== "none" && s.auth !== "optional") return false;
      if (!kw) return true;
      return [
        s.name,
        s.publisher,
        s.summary,
        s.tags.join(" "),
        s.useCases.join(" "),
        mcpCategoryLabels[s.category],
        s.slug,
      ]
        .join(" ")
        .toLowerCase()
        .includes(kw);
    });
    const rank = (s: McpServer) => (s.starter ? 0 : s.official ? 1 : 2);
    if (sort === "name") {
      out.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    } else {
      out.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "zh-CN"));
    }
    return out;
  }, [servers, q, category, freeOnly, sort]);

  const active = (q.trim() ? 1 : 0) + (category !== "all" ? 1 : 0) + (freeOnly ? 1 : 0);

  const resetAll = () => {
    setQ("");
    setCategory("all");
    setFreeOnly(false);
    setSort("recommended");
    syncUrl({ q: "", category: "all", free: "all", sort: "recommended" });
  };

  return (
    <div id="servers">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
          <input
            type="search"
            aria-label="搜索 MCP 服务"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              syncUrl({ q: e.target.value });
            }}
            placeholder="搜名字或用途，例如 搜索 / 文档 / 浏览器 / 数据库…"
            className="h-11 w-full rounded-xl border border-line bg-panel pl-10 pr-9 text-note outline-none transition placeholder:text-dim focus:border-brand/50 focus:bg-panel-2"
          />
          {q && (
            <button
              onClick={() => {
                setQ("");
                syncUrl({ q: "" });
              }}
              aria-label="清空搜索"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dim hover:text-fg"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <select
          value={sort}
          aria-label="排序方式"
          onChange={(e) => {
            setSort(e.target.value as SortKey);
            syncUrl({ sort: e.target.value });
          }}
          className="h-11 rounded-xl border border-line bg-panel px-3 text-note text-muted outline-none focus:border-brand/50"
        >
          <option value="recommended">新手推荐优先</option>
          <option value="name">名称 A–Z</option>
        </select>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Chip
          active={category === "all"}
          onClick={() => {
            setCategory("all");
            syncUrl({ category: "all" });
          }}
        >
          全部用途
        </Chip>
        {categoryOptions.map((o) => (
          <Chip
            key={o.value}
            active={category === o.value}
            onClick={() => {
              setCategory(o.value as McpCategory);
              syncUrl({ category: o.value });
            }}
          >
            {o.label}
          </Chip>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-label text-dim">门槛</span>
        <Chip
          active={!freeOnly}
          onClick={() => {
            setFreeOnly(false);
            syncUrl({ free: "all" });
          }}
          subtle
        >
          不限
        </Chip>
        <Chip
          active={freeOnly}
          onClick={() => {
            setFreeOnly(true);
            syncUrl({ free: "1" });
          }}
          subtle
        >
          免 Key / Key 可选
        </Chip>
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 text-label text-dim">
        <span>
          共 <span className="font-mono text-fg">{list.length}</span> 个服务
          {active > 0 && ` · ${active} 项筛选生效`}
          <span className="ml-2 text-dim">· {sortLabels[sort]}</span>
        </span>
        <div className="flex items-baseline gap-3">
          {active > 0 && (
            <button onClick={resetAll} className="text-label text-muted hover:text-fg">
              重置
            </button>
          )}
          <span className="text-caption">收录不代表推荐 · 带「可读写」的接之前先看清楚</span>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-note text-muted">没有匹配的 MCP 服务</p>
          <p className="mt-1 text-label text-dim">换个用途，或清空关键词</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <McpCard key={s.slug} server={s} />
          ))}
        </div>
      )}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
  subtle,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  subtle?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={
        active
          ? "rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-label text-brand transition"
          : `rounded-full border border-line bg-panel px-3 py-1 text-label transition hover:border-brand/30 hover:text-fg ${
              subtle ? "text-dim" : "text-muted"
            }`
      }
    >
      {children}
    </button>
  );
}