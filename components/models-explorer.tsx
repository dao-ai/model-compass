"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { Search, X, SlidersHorizontal, Building2 } from "lucide-react";
import type { Model } from "@/lib/types";
import { modelTypeOptions, modelTypeLabels } from "@/data/models";
import { createSearcher } from "@/lib/search";
import { ModelCard } from "@/components/model-card";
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

type SortKey = "default" | "new" | "context";

/** Radix Select 2.x 的 SelectValue 不再自动回填选中项文本，需显式给它 children */
const sortLabels: Record<SortKey, string> = {
  default: "最新代优先",
  new: "最近更新",
  context: "上下文从大到小",
};

/**
 * 与 /agents 一致的筛选状态回写：replaceState，不产生历史记录；
 * 分享链接或刷新后能保持当前筛选（含排序）。静态导出下不用 useSearchParams。
 */
function syncUrl(next: {
  q?: string;
  type?: string;
  openness?: string;
  vendor?: string;
  sort?: string;
  page?: string;
}) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const apply = (key: string, value: string | undefined, defaults: string[]) => {
    if (!value || defaults.includes(value)) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  };
  // 默认值按各自的键判断：搜索词恰好叫 "default" 时不能被当成默认排序删掉
  if ("q" in next) apply("q", next.q, [""]);
  if ("type" in next) apply("type", next.type, ["all"]);
  if ("openness" in next) apply("openness", next.openness, ["all"]);
  if ("vendor" in next) apply("vendor", next.vendor, ["all"]);
  if ("sort" in next) apply("sort", next.sort, ["default"]);
  if ("page" in next) apply("page", next.page, ["", "1"]);
  const qs = url.searchParams.toString();
  window.history.replaceState(
    null,
    "",
    `${url.pathname}${qs ? `?${qs}` : ""}${url.hash}`,
  );
}

export function ModelsExplorer({ models }: { models: Model[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("all");
  const [openness, setOpenness] = useState<string>("all");
  const [vendor, setVendor] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("default");
  const [page, setPage] = useState(1);
  const listTopRef = useRef<HTMLDivElement>(null);

  // 从 URL 同步初始筛选（支持首页搜索跳转、导航分类跳转、分享链接）
  // 注意：不用 useSearchParams——静态导出时它会让整页退出预渲染，页面只剩空壳
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlType = sp.get("type");
    const urlOpenness = sp.get("openness");
    const urlVendor = sp.get("vendor");
    const urlSort = sp.get("sort");
    const urlPage = Number.parseInt(sp.get("page") ?? "", 10);
    if (urlQ) setQ(urlQ);
    if (urlType && modelTypeOptions.some((o) => o.value === urlType)) setType(urlType);
    if (urlOpenness && ["open", "closed"].includes(urlOpenness)) setOpenness(urlOpenness);
    if (urlVendor && models.some((m) => m.vendor === urlVendor)) setVendor(urlVendor);
    if (urlSort && ["default", "new", "context"].includes(urlSort)) {
      setSort(urlSort as SortKey);
    }
    if (Number.isFinite(urlPage) && urlPage > 1) setPage(urlPage);
  }, [models]);

  // 按模型数降序排列，方便一眼找到主要厂商；同名厂商已在上游归一化
  const vendorStats = useMemo(() => {
    const counts = new Map<string, number>();
    models.forEach((m) => counts.set(m.vendor, (counts.get(m.vendor) ?? 0) + 1));
    return Array.from(counts.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"),
    );
  }, [models]);

  // 高频厂商做成快捷 chips，选中的冷门厂商也补进来，避免高亮消失
  const quickVendors = useMemo(() => {
    const top = vendorStats.slice(0, 8).map(([v]) => v);
    if (vendor !== "all" && !top.includes(vendor)) top.push(vendor);
    return top;
  }, [vendorStats, vendor]);

  const search = useMemo(
    () =>
      createSearcher(models, (m) => ({
        name: m.name,
        vendor: m.vendor,
        summary: m.summary,
        tags: m.tags.join(" "),
        extra: [modelTypeLabels[m.type], m.openness === "open" ? "开源" : "闭源"].join(" "),
      })),
    [models],
  );

  const list = useMemo(() => {
    const filtered = models.filter((m) => {
      if (type !== "all" && m.type !== type) return false;
      if (openness !== "all" && m.openness !== openness) return false;
      if (vendor !== "all" && m.vendor !== vendor) return false;
      return true;
    });
    let out = search(q, filtered);

    // 默认：新一代在前。已停用的永远沉底，避免旧型号抢占首屏
    if (sort === "default") {
      const rank = (m: Model) =>
        m.tags.includes("已停用") ? 2 : m.tags.includes("上一代") ? 1 : 0;
      out = [...out].sort(
        (a, b) => rank(a) - rank(b) || b.releaseDate.localeCompare(a.releaseDate),
      );
    } else if (sort === "new") {
      out = [...out].sort((a, b) => b.updated.localeCompare(a.updated));
    } else if (sort === "context") {
      out = [...out].sort((a, b) => (b.context ?? 0) - (a.context ?? 0));
    }
    return out;
  }, [models, search, q, type, openness, vendor, sort]);

  // 分页：全量在客户端切，URL 里的 page 从 1 开始、等于 1 时不写参数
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
    // 翻页后回到列表顶部（避开吸顶导航），并把焦点交给计数行，读屏能感知内容已换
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

  const active =
    (q.trim() ? 1 : 0) +
    (type !== "all" ? 1 : 0) +
    (openness !== "all" ? 1 : 0) +
    (vendor !== "all" ? 1 : 0);

  const resetAll = () => {
    setQ("");
    setType("all");
    setOpenness("all");
    setVendor("all");
    setSort("default");
    setPage(1);
    syncUrl({
      q: "",
      type: "all",
      openness: "all",
      vendor: "all",
      sort: "default",
      page: "1",
    });
  };

  /** 任何筛选/排序/搜索变化都从第 1 页重新开始，否则会停在越界的页码上 */
  const resetPage = () => setPage(1);

  return (
    <div>
      {/* 搜索 + 筛选 + 排序 */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
          <input
            type="search"
            aria-label="搜索模型"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              resetPage();
              syncUrl({ q: e.target.value, page: "1" });
            }}
            placeholder="按名称、厂商、标签搜索，支持拼音与模糊…"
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

        <div className="flex gap-2">
          <Select
            value={vendor}
            onValueChange={(value) => {
              setVendor(value);
              resetPage();
              syncUrl({ vendor: value, page: "1" });
            }}
          >
            <SelectTrigger aria-label="按厂商筛选" className="min-w-[8.5rem]">
              <SelectValue placeholder="全部厂商">
                {vendor === "all"
                  ? "全部厂商"
                  : `${vendor} (${vendorStats.find(([v]) => v === vendor)?.[1] ?? 0})`}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">全部厂商</SelectItem>
                {vendorStats.map(([v, count]) => (
                  <SelectItem key={v} value={v}>
                    {v} ({count})
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={sort}
            onValueChange={(value) => {
              setSort(value as SortKey);
              resetPage();
              syncUrl({ sort: value, page: "1" });
            }}
          >
            <SelectTrigger aria-label="排序方式" className="min-w-[9rem]">
              <SelectValue placeholder="最新代优先">{sortLabels[sort]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="default">最新代优先</SelectItem>
                <SelectItem value="new">最近更新</SelectItem>
                <SelectItem value="context">上下文从大到小</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 筛选 chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-label text-dim">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          类型
        </span>
        <ToggleGroup
          type="single"
          value={type}
          onValueChange={(value) => {
            // Radix 单选允许点已选项取消，这里忽略空值，保持"始终有一个分类"
            if (!value) return;
            setType(value);
            resetPage();
            syncUrl({ type: value, page: "1" });
          }}
        >
          <ToggleGroupItem value="all">全部</ToggleGroupItem>
          {modelTypeOptions.map((o) => (
            <ToggleGroupItem key={o.value} value={o.value}>
              {o.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <span className="ml-3 mr-1 text-label text-dim">开源状态</span>
        <ToggleGroup
          type="single"
          value={openness}
          onValueChange={(value) => {
            if (!value) return;
            setOpenness(value);
            resetPage();
            syncUrl({ openness: value, page: "1" });
          }}
        >
          <ToggleGroupItem value="all">不限</ToggleGroupItem>
          <ToggleGroupItem value="open">开源</ToggleGroupItem>
          <ToggleGroupItem value="closed">闭源</ToggleGroupItem>
        </ToggleGroup>
      </div>

      {/* 厂商快捷筛选（完整列表见上方下拉，两者状态同步） */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-label text-dim">
          <Building2 className="h-3.5 w-3.5" />
          厂商
        </span>
        <ToggleGroup
          type="single"
          value={vendor}
          onValueChange={(value) => {
            if (!value) return;
            setVendor(value);
            resetPage();
            syncUrl({ vendor: value, page: "1" });
          }}
        >
          <ToggleGroupItem value="all">全部</ToggleGroupItem>
          {quickVendors.map((v) => (
            <ToggleGroupItem key={v} value={v}>
              {v}
              <span className="ml-1 font-mono opacity-60">
                {vendorStats.find(([name]) => name === v)?.[1]}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div
        ref={listTopRef}
        tabIndex={-1}
        className="mt-6 flex items-center justify-between text-label text-dim outline-none"
      >
        <span aria-live="polite">
          共 <span className="font-mono text-fg">{list.length}</span> 个模型
          {pageCount > 1 && ` · 第 ${currentPage}/${pageCount} 页`}
          {active > 0 && ` · ${active} 项筛选生效`}
        </span>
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
      </div>

      {list.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-note text-muted">没有匹配的模型</p>
          <p className="mt-1 text-label text-dim">试试更短的关键词，或清空筛选</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {pageItems.map((m) => (
            <ModelCard key={m.slug} model={m} />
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
