"use client";

import { useMemo, useState, useEffect, useRef } from "react";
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
import { DEFAULT_PAGE_SIZE, PaginationNav } from "@/components/pagination-nav";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group";

type AgentSortKey = "new" | "old" | "name";

const sortLabels: Record<AgentSortKey, string> = {
  new: "按上线时间倒序",
  old: "按上线时间正序",
  name: "按名称 A–Z",
};

/** 下拉按钮里显示的短文案（长句留给结果说明用） */
const sortTriggerLabels: Record<AgentSortKey, string> = {
  new: "最新上线",
  old: "最早上线",
  name: "名称 A–Z",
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
  page?: string;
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
  if ("page" in next) apply("page", next.page, ["", "1"]);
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
  const [page, setPage] = useState(1);
  const listTopRef = useRef<HTMLDivElement>(null);

  // 不用 useSearchParams：它会导致静态导出整页退出预渲染
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlCat = sp.get("category");
    const urlKind = sp.get("kind");
    const urlPricing = sp.get("pricing");
    const urlSort = sp.get("sort");
    const urlPage = Number.parseInt(sp.get("page") ?? "", 10);
    if (urlQ) setQ(urlQ);
    if (urlCat && agentCategoryOptions.some((o) => o.value === urlCat)) setCategory(urlCat);
    if (urlKind && kindOptions.some((o) => o.value === urlKind)) setKind(urlKind);
    if (urlPricing && Object.keys(pricingLabels).includes(urlPricing)) setPricing(urlPricing);
    if (urlSort && ["new", "old", "name"].includes(urlSort)) {
      setSort(urlSort as AgentSortKey);
    }
    if (Number.isFinite(urlPage) && urlPage > 1) setPage(urlPage);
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

  // 分页：客户端切片，page=1 不写进 URL
  const pageCount = Math.max(1, Math.ceil(list.length / DEFAULT_PAGE_SIZE));
  const currentPage = Math.min(Math.max(page, 1), pageCount);
  const pageItems = useMemo(
    () =>
      list.slice(
        (currentPage - 1) * DEFAULT_PAGE_SIZE,
        currentPage * DEFAULT_PAGE_SIZE,
      ),
    [list, currentPage],
  );

  const changePage = (next: number) => {
    const target = Math.min(Math.max(next, 1), pageCount);
    if (target === currentPage) return;
    setPage(target);
    syncUrl({ page: String(target) });
    requestAnimationFrame(() => {
      const el = listTopRef.current;
      if (!el) return;
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - 88,
        behavior: "smooth",
      });
      el.focus({ preventScroll: true });
    });
  };

  /** 筛选/排序/搜索变化一律回到第 1 页 */
  const resetPage = () => setPage(1);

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
    resetPage();
    syncUrl({
      q: "",
      category: "all",
      kind: "all",
      pricing: "all",
      sort: "new",
      page: "1",
    });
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
              resetPage();
              syncUrl({ q: e.target.value, page: "1" });
            }}
            placeholder="搜产品名或场景，支持拼音与模糊，例如 剪辑 / 编程 / tyqw…"
            className="h-11 w-full rounded-xl border border-line bg-panel pl-10 pr-9 text-note outline-none transition placeholder:text-dim focus:border-brand/50 focus:bg-panel-2"
          />
          {q && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => {
                setQ("");
                resetPage();
                syncUrl({ q: "", page: "1" });
              }}
              aria-label="清空搜索"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-dim hover:text-fg"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
        <Select
          value={sort}
          onValueChange={(value) => {
            setSort(value as AgentSortKey);
            resetPage();
            syncUrl({ sort: value, page: "1" });
          }}
        >
          <SelectTrigger aria-label="排序方式" className="min-w-[8.5rem]">
            <SelectValue placeholder="最新上线">{sortTriggerLabels[sort]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="new">最新上线</SelectItem>
              <SelectItem value="old">最早上线</SelectItem>
              <SelectItem value="name">名称 A–Z</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          value={category}
          onValueChange={(value) => {
            if (!value) return;
            setCategory(value);
            resetPage();
            syncUrl({ category: value, page: "1" });
          }}
        >
          <ToggleGroupItem value="all">全部场景</ToggleGroupItem>
          {categoryOptions.map((o) => (
            <ToggleGroupItem key={o.value} value={o.value}>
              {o.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-label text-dim">产品形态</span>
        <ToggleGroup
          type="single"
          variant="subtle"
          value={kind}
          onValueChange={(value) => {
            if (!value) return;
            setKind(value);
            resetPage();
            syncUrl({ kind: value, page: "1" });
          }}
        >
          <ToggleGroupItem value="all">不限</ToggleGroupItem>
          {kindOptions.map((o) => (
            <ToggleGroupItem key={o.value} value={o.value}>
              {o.label}
              <span className="ml-1 font-mono opacity-60">
                {kindCounts[o.value] ?? 0}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-label text-dim">付费模式</span>
        <ToggleGroup
          type="single"
          variant="subtle"
          value={pricing}
          onValueChange={(value) => {
            if (!value) return;
            setPricing(value);
            resetPage();
            syncUrl({ pricing: value, page: "1" });
          }}
        >
          <ToggleGroupItem value="all">不限</ToggleGroupItem>
          {Object.entries(pricingLabels).map(([k, label]) => (
            <ToggleGroupItem key={k} value={k}>
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div
        ref={listTopRef}
        tabIndex={-1}
        className="mt-6 flex flex-wrap items-baseline justify-between gap-2 text-label text-dim outline-none"
      >
        <span aria-live="polite">
          共 <span className="font-mono text-fg">{list.length}</span> 个产品
          {pageCount > 1 && ` · 第 ${currentPage}/${pageCount} 页`}
          {active > 0 && ` · ${active} 项筛选生效`}
          <span className="ml-2 text-dim">· {sortLabels[sort]}</span>
        </span>
        <div className="flex items-baseline gap-3">
          {active > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={resetAll}
              className="text-label"
            >
              重置
            </Button>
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
          {pageItems.map((a) => (
            <AgentCard key={a.slug} agent={a} />
          ))}
        </div>
      )}

      <PaginationNav
        page={currentPage}
        pageCount={pageCount}
        onPageChange={changePage}
      />
    </div>
  );
}
