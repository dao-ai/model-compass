"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { Search, X, SlidersHorizontal, Building2 } from "lucide-react";
import type { Hardware } from "@/lib/types";
import {
  hardwareCategoryLabels,
  hardwareCategoryNotes,
  hardwareCategoryOptions,
  hardwareStatusLabels,
  hardwareStatusOptions,
  hardwareVerifiedAt,
} from "@/data/hardware";
import { createSearcher } from "@/lib/search";
import { isPlannedNode, nodeMonth } from "@/lib/format";
import { HardwareCard } from "@/components/hardware-card";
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

type SortKey = "default" | "new" | "name";

/** Radix Select 2.x 的 SelectValue 不会自己回填文案，children 必须显式给 */
const sortLabels: Record<SortKey, string> = {
  default: "精选顺序",
  new: "最新节点",
  name: "按名称",
};

/**
 * 与 /models、/agents 一致的筛选回写：replaceState 不留历史，
 * 分享链接或刷新后仍保持当前筛选。静态导出下不用 useSearchParams。
 */
function syncUrl(next: {
  q?: string;
  category?: string;
  status?: string;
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
  if ("q" in next) apply("q", next.q, [""]);
  if ("category" in next) apply("category", next.category, ["all"]);
  if ("status" in next) apply("status", next.status, ["all"]);
  if ("vendor" in next) apply("vendor", next.vendor, ["all"]);
  if ("sort" in next) apply("sort", next.sort, ["new"]);
  if ("page" in next) apply("page", next.page, ["", "1"]);
  const qs = url.searchParams.toString();
  window.history.replaceState(
    null,
    "",
    `${url.pathname}${qs ? `?${qs}` : ""}${url.hash}`,
  );
}

export function HardwareExplorer({ items }: { items: Hardware[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");
  const [vendor, setVendor] = useState<string>("all");
  // 默认按节点从新到旧：硬件是「什么时候出现」比「我手写的品类顺序」更有用的检索入口
  const [sort, setSort] = useState<SortKey>("new");
  const [page, setPage] = useState(1);
  const listTopRef = useRef<HTMLDivElement>(null);

  // URL 同步放在 effect 里：静态导出时若用 useSearchParams，整页会退出预渲染
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlCategory = sp.get("category");
    const urlStatus = sp.get("status");
    const urlVendor = sp.get("vendor");
    const urlSort = sp.get("sort");
    const urlPage = Number.parseInt(sp.get("page") ?? "", 10);
    if (urlQ) setQ(urlQ);
    if (urlCategory && hardwareCategoryOptions.some((o) => o.value === urlCategory)) {
      setCategory(urlCategory);
    }
    if (urlStatus && hardwareStatusOptions.some((o) => o.value === urlStatus)) {
      setStatus(urlStatus);
    }
    if (urlVendor && items.some((i) => i.vendor === urlVendor)) setVendor(urlVendor);
    if (urlSort && ["default", "new", "name"].includes(urlSort)) {
      setSort(urlSort as SortKey);
    }
    if (Number.isFinite(urlPage) && urlPage > 1) setPage(urlPage);
  }, [items]);

  const vendorStats = useMemo(() => {
    const counts = new Map<string, number>();
    items.forEach((i) => counts.set(i.vendor, (counts.get(i.vendor) ?? 0) + 1));
    return Array.from(counts.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"),
    );
  }, [items]);

  const quickVendors = useMemo(() => {
    const top = vendorStats.slice(0, 6).map(([v]) => v);
    if (vendor !== "all" && !top.includes(vendor)) top.push(vendor);
    return top;
  }, [vendorStats, vendor]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    items.forEach((i) =>
      counts.set(i.category, (counts.get(i.category) ?? 0) + 1),
    );
    return counts;
  }, [items]);

  const search = useMemo(
    () =>
      createSearcher(items, (i) => ({
        name: i.name,
        vendor: i.vendor,
        summary: i.summary,
        tags: i.tags.join(" "),
        extra: [
          hardwareCategoryLabels[i.category],
          hardwareStatusLabels[i.status],
          i.form,
        ].join(" "),
      })),
    [items],
  );

  const list = useMemo(() => {
    const filtered = items.filter((i) => {
      if (category !== "all" && i.category !== category) return false;
      if (status !== "all" && i.status !== status) return false;
      if (vendor !== "all" && i.vendor !== vendor) return false;
      return true;
    });
    let out = search(q, filtered);

    // 默认「最新节点」：已发生的按新到旧在前，尚未发生的计划节点沉到末尾
    if (sort === "new") {
      out = [...out].sort((a, b) => {
        const pa = isPlannedNode(a.releaseDate, hardwareVerifiedAt);
        const pb = isPlannedNode(b.releaseDate, hardwareVerifiedAt);
        if (pa !== pb) return pa ? 1 : -1;
        return (
          nodeMonth(b.releaseDate).localeCompare(nodeMonth(a.releaseDate)) ||
          a.name.localeCompare(b.name, "zh-CN")
        );
      });
    } else if (sort === "name") {
      out = [...out].sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    }
    // 「精选顺序」= JSON 里的手写顺序：按品类铺开、同类里代表机型在前
    return out;
  }, [items, search, q, category, status, vendor, sort]);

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
    (status !== "all" ? 1 : 0) +
    (vendor !== "all" ? 1 : 0);

  const resetAll = () => {
    setQ("");
    setCategory("all");
    setStatus("all");
    setVendor("all");
    setSort("new");
    resetPage();
    syncUrl({
      q: "",
      category: "all",
      status: "all",
      vendor: "all",
      sort: "new",
      page: "1",
    });
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
          <input
            type="search"
            aria-label="搜索智能硬件"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              resetPage();
              syncUrl({ q: e.target.value, page: "1" });
            }}
            placeholder="搜产品、厂商、形态，例如 机器狗 / 宇树 / 植入式…"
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
            <SelectTrigger aria-label="排序方式" className="min-w-[7.5rem]">
              <SelectValue placeholder="最新节点">{sortLabels[sort]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="new">最新节点</SelectItem>
                <SelectItem value="default">精选顺序</SelectItem>
                <SelectItem value="name">按名称</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-label text-dim">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          品类
        </span>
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
          <ToggleGroupItem value="all">全部</ToggleGroupItem>
          {hardwareCategoryOptions.map((o) => (
            <ToggleGroupItem key={o.value} value={o.value}>
              {o.label}
              <span className="ml-1 font-mono opacity-60">
                {categoryCounts.get(o.value) ?? 0}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <span className="ml-3 mr-1 text-label text-dim">进度</span>
        <ToggleGroup
          type="single"
          value={status}
          onValueChange={(value) => {
            if (!value) return;
            setStatus(value);
            resetPage();
            syncUrl({ status: value, page: "1" });
          }}
        >
          <ToggleGroupItem value="all">不限</ToggleGroupItem>
          {hardwareStatusOptions.map((o) => (
            <ToggleGroupItem key={o.value} value={o.value}>
              {o.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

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

      <p className="mt-4 text-label leading-relaxed text-dim">
        {category === "all"
          ? "人形机器人、机器狗、自动驾驶、脑机接口只是其中四类：往下还有 AI 眼镜、无人机、外骨骼，以及把模型做成实物的 3D 打印、把实物扫成模型的 3D 扫描。"
          : hardwareCategoryNotes[category as Hardware["category"]]}
      </p>

      <div
        ref={listTopRef}
        tabIndex={-1}
        className="mt-3 flex items-center justify-between text-label text-dim outline-none"
      >
        <span aria-live="polite">
          共 <span className="font-mono text-fg">{list.length}</span> 款硬件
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
          <p className="text-note text-muted">没有匹配的硬件</p>
          <p className="mt-1 text-label text-dim">试试更短的关键词，或清空筛选</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {pageItems.map((i) => (
            <HardwareCard key={i.slug} item={i} />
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
