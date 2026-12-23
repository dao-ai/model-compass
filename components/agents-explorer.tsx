"use client";

import { useMemo, useState, useEffect } from "react";
import { Search, X } from "lucide-react";
import type { AgentProduct } from "@/lib/types";
import {
  agentCategoryOptions,
  agentsVerifiedAt,
  categoryLabels,
  kindLabels,
  kindOptions,
  pricingLabels,
} from "@/data/agents";
import { createSearcher } from "@/lib/search";
import { AgentCard } from "@/components/agent-card";

type AgentSortKey = "new" | "old" | "name";

const sortLabels: Record<AgentSortKey, string> = {
  new: "按上线时间倒序",
  old: "按上线时间正序",
  name: "按名称 A–Z",
};

/**
 * 把筛选状态写回地址栏（replaceState，不产生新的历史记录），
 * 这样分享链接或刷新页面都能保持当前筛选与排序。只覆盖传入的键，其余参数保留。
 */
function syncUrl(next: {
  q?: string;
  category?: string;
  kind?: string;
  pricing?: string;
  sort?: string;
}) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const apply = (key: string, value: string | undefined, defaults: string[]) => {
    if (!value || defaults.includes(value)) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  };
  // 默认值按各自的键判断：搜索词恰好叫 "new" 时不能被当成默认排序删掉
  if ("q" in next) apply("q", next.q, [""]);
  if ("category" in next) apply("category", next.category, ["all"]);
  if ("kind" in next) apply("kind", next.kind, ["all"]);
  if ("pricing" in next) apply("pricing", next.pricing, ["all"]);
  if ("sort" in next) apply("sort", next.sort, ["new"]);
  const qs = url.searchParams.toString();
  window.history.replaceState(
    null,
    "",
    `${url.pathname}${qs ? `?${qs}` : ""}${url.hash}`,
  );
}

export function AgentsExplorer({ agents }: { agents: AgentProduct[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [kind, setKind] = useState("all");
  const [pricing, setPricing] = useState("all");
  const [sort, setSort] = useState<AgentSortKey>("new");

  // 不用 useSearchParams：它会导致静态导出整页退出预渲染
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlCat = sp.get("category");
    const urlKind = sp.get("kind");
    const urlPricing = sp.get("pricing");
    const urlSort = sp.get("sort");
    if (urlQ) setQ(urlQ);
    if (urlCat && agentCategoryOptions.some((o) => o.value === urlCat)) setCategory(urlCat);
    if (urlKind && kindOptions.some((o) => o.value === urlKind)) setKind(urlKind);
    if (urlPricing && Object.keys(pricingLabels).includes(urlPricing)) setPricing(urlPricing);
    if (urlSort && ["new", "old", "name"].includes(urlSort)) {
      setSort(urlSort as AgentSortKey);
    }
  }, []);

  // 只展示数据里实际存在的场景，避免出现点了永远 0 结果的空筛选器
  const categoryOptions = useMemo(
    () =>
      agentCategoryOptions.filter((o) =>
        agents.some((a) => a.category === o.value),
      ),
    [agents],
  );

  const kindCounts = useMemo(
    () =>
      Object.fromEntries(
        kindOptions.map((o) => [
          o.value,
          agents.filter((a) => a.kind === o.value).length,
        ]),
      ) as Record<string, number>,
    [agents],
  );

  const search = useMemo(
    () =>
      createSearcher(agents, (a) => ({
        name: a.name,
        vendor: a.vendor,
        summary: a.summary,
        tags: a.tags.join(" "),
        extra: [
          categoryLabels[a.category],
          kindLabels[a.kind],
          pricingLabels[a.pricing],
        ].join(" "),
      })),
    [agents],
  );

  const list = useMemo(() => {
    const filtered = agents.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (kind !== "all" && a.kind !== kind) return false;
      if (pricing !== "all" && a.pricing !== pricing) return false;
      return true;
    });
    const out = search(q, filtered);
    // releaseDate 形如 "2026-09" 或 "2023"，字符串比较即等价于时间比较
    if (sort === "old") {
      out.sort((a, b) => String(a.releaseDate).localeCompare(String(b.releaseDate)));
    } else if (sort === "name") {
      out.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    } else {
      out.sort((a, b) => String(b.releaseDate).localeCompare(String(a.releaseDate)));
    }
    return out;
  }, [agents, search, q, category, kind, pricing, sort]);

  const active =
    (q.trim() ? 1 : 0) +
    (category !== "all" ? 1 : 0) +
    (kind !== "all" ? 1 : 0) +
    (pricing !== "all" ? 1 : 0);

  const resetAll = () => {
    setQ("");
    setCategory("all");
    setKind("all");
    setPricing("all");
    setSort("new");
    syncUrl({ q: "", category: "all", kind: "all", pricing: "all", sort: "new" });
  };

  return (
    <div>
      {/* 搜索 + 排序，与 /models 的筛选行对齐 */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
          <input
            type="search"
            aria-label="搜索 Agent 产品"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              syncUrl({ q: e.target.value });
            }}
            placeholder="搜产品名或场景，支持拼音与模糊，例如 剪辑 / 编程 / tyqw…"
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
            setSort(e.target.value as AgentSortKey);
            syncUrl({ sort: e.target.value });
          }}
          className="h-11 rounded-xl border border-line bg-panel px-3 text-note text-muted outline-none focus:border-brand/50"
        >
          <option value="new">最新上线</option>
          <option value="old">最早上线</option>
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
          全部场景
        </Chip>
        {categoryOptions.map((o) => (
          <Chip
            key={o.value}
            active={category === o.value}
            onClick={() => {
              setCategory(o.value);
              syncUrl({ category: o.value });
            }}
          >
            {o.label}
          </Chip>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-label text-dim">产品形态</span>
        <Chip
          active={kind === "all"}
          onClick={() => {
            setKind("all");
            syncUrl({ kind: "all" });
          }}
          subtle
        >
          不限
        </Chip>
        {kindOptions.map((o) => (
          <Chip
            key={o.value}
            active={kind === o.value}
            onClick={() => {
              setKind(o.value);
              syncUrl({ kind: o.value });
            }}
            subtle
          >
            {o.label}
            <span className="ml-1 font-mono text-dim">{kindCounts[o.value] ?? 0}</span>
          </Chip>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-label text-dim">付费模式</span>
        <Chip
          active={pricing === "all"}
          onClick={() => {
            setPricing("all");
            syncUrl({ pricing: "all" });
          }}
          subtle
        >
          不限
        </Chip>
        {Object.entries(pricingLabels).map(([k, label]) => (
          <Chip
            key={k}
            active={pricing === k}
            onClick={() => {
              setPricing(k);
              syncUrl({ pricing: k });
            }}
            subtle
          >
            {label}
          </Chip>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 text-label text-dim">
        <span>
          共 <span className="font-mono text-fg">{list.length}</span> 个产品
          {active > 0 && ` · ${active} 项筛选生效`}
          <span className="ml-2 text-dim">· {sortLabels[sort]}</span>
        </span>
        <div className="flex items-baseline gap-3">
          {active > 0 && (
            <button
              onClick={resetAll}
              className="text-label text-muted hover:text-fg"
            >
              重置
            </button>
          )}
          <span className="text-caption">
            资料核对 {agentsVerifiedAt} · Agent 持续迭代，不标「上一代 / 已停用」
          </span>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-note text-muted">没有匹配的产品</p>
          <p className="mt-1 text-label text-dim">换个场景，或清空关键词</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => (
            <AgentCard key={a.slug} agent={a} />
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
