"use client";

import { useMemo, useState, useEffect } from "react";
import { Search, X, SlidersHorizontal, Building2 } from "lucide-react";
import type { Model } from "@/lib/types";
import { modelTypeOptions, modelTypeLabels } from "@/data/models";
import { createSearcher } from "@/lib/search";
import { ModelCard } from "@/components/model-card";

type SortKey = "default" | "new" | "context";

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

  // 从 URL 同步初始筛选（支持首页搜索跳转、导航分类跳转、分享链接）
  // 注意：不用 useSearchParams——静态导出时它会让整页退出预渲染，页面只剩空壳
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlType = sp.get("type");
    const urlOpenness = sp.get("openness");
    const urlVendor = sp.get("vendor");
    const urlSort = sp.get("sort");
    if (urlQ) setQ(urlQ);
    if (urlType && modelTypeOptions.some((o) => o.value === urlType)) setType(urlType);
    if (urlOpenness && ["open", "closed"].includes(urlOpenness)) setOpenness(urlOpenness);
    if (urlVendor && models.some((m) => m.vendor === urlVendor)) setVendor(urlVendor);
    if (urlSort && ["default", "new", "context"].includes(urlSort)) {
      setSort(urlSort as SortKey);
    }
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
    syncUrl({ q: "", type: "all", openness: "all", vendor: "all", sort: "default" });
  };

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
              syncUrl({ q: e.target.value });
            }}
            placeholder="按名称、厂商、标签搜索，支持拼音与模糊…"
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

        <div className="flex gap-2">
          <select
            value={vendor}
            aria-label="按厂商筛选"
            onChange={(e) => {
              setVendor(e.target.value);
              syncUrl({ vendor: e.target.value });
            }}
            className="h-11 rounded-xl border border-line bg-panel px-3 text-note text-muted outline-none focus:border-brand/50"
          >
            <option value="all">全部厂商</option>
            {vendorStats.map(([v, count]) => (
              <option key={v} value={v}>
                {v} ({count})
              </option>
            ))}
          </select>
          <select
            value={sort}
            aria-label="排序方式"
            onChange={(e) => {
              setSort(e.target.value as SortKey);
              syncUrl({ sort: e.target.value });
            }}
            className="h-11 rounded-xl border border-line bg-panel px-3 text-note text-muted outline-none focus:border-brand/50"
          >
            <option value="default">最新代优先</option>
            <option value="new">最近更新</option>
            <option value="context">上下文从大到小</option>
          </select>
        </div>
      </div>

      {/* 筛选 chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-label text-dim">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          类型
        </span>
        <Chip
          active={type === "all"}
          onClick={() => {
            setType("all");
            syncUrl({ type: "all" });
          }}
        >
          全部
        </Chip>
        {modelTypeOptions.map((o) => (
          <Chip
            key={o.value}
            active={type === o.value}
            onClick={() => {
              setType(o.value);
              syncUrl({ type: o.value });
            }}
          >
            {o.label}
          </Chip>
        ))}

        <span className="ml-3 mr-1 text-label text-dim">开源状态</span>
        {[
          { value: "all", label: "不限" },
          { value: "open", label: "开源" },
          { value: "closed", label: "闭源" },
        ].map((o) => (
          <Chip
            key={o.value}
            active={openness === o.value}
            onClick={() => {
              setOpenness(o.value);
              syncUrl({ openness: o.value });
            }}
          >
            {o.label}
          </Chip>
        ))}
      </div>

      {/* 厂商快捷筛选（完整列表见上方下拉，两者状态同步） */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-label text-dim">
          <Building2 className="h-3.5 w-3.5" />
          厂商
        </span>
        <Chip
          active={vendor === "all"}
          onClick={() => {
            setVendor("all");
            syncUrl({ vendor: "all" });
          }}
        >
          全部
        </Chip>
        {quickVendors.map((v) => (
          <Chip
            key={v}
            active={vendor === v}
            onClick={() => {
              const next = vendor === v ? "all" : v;
              setVendor(next);
              syncUrl({ vendor: next });
            }}
          >
            {v}
            <span className="ml-1 font-mono opacity-60">
              {vendorStats.find(([name]) => name === v)?.[1]}
            </span>
          </Chip>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between text-label text-dim">
        <span>
          共 <span className="font-mono text-fg">{list.length}</span> 个模型
          {active > 0 && ` · ${active} 项筛选生效`}
        </span>
        {active > 0 && (
          <button onClick={resetAll} className="hover:text-fg">
            重置
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-note text-muted">没有匹配的模型</p>
          <p className="mt-1 text-label text-dim">试试更短的关键词，或清空筛选</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((m) => (
            <ModelCard key={m.slug} model={m} />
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
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={
        active
          ? "rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-label text-brand transition"
          : "rounded-full border border-line bg-panel px-3 py-1 text-label text-muted transition hover:border-brand/30 hover:text-fg"
      }
    >
      {children}
    </button>
  );
}
