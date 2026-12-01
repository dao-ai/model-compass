"use client";

import { useMemo, useState, useEffect } from "react";
import { Search, X, SlidersHorizontal } from "lucide-react";
import type { Model } from "@/lib/types";
import { modelTypeOptions, modelTypeLabels } from "@/data/models";
import { ModelCard } from "@/components/model-card";

type SortKey = "default" | "new" | "context";

export function ModelsExplorer({ models }: { models: Model[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("all");
  const [openness, setOpenness] = useState<string>("all");
  const [vendor, setVendor] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("default");

  // 从 URL 同步初始筛选（支持首页搜索跳转、导航分类跳转）
  // 注意：不用 useSearchParams——静态导出时它会让整页退出预渲染，页面只剩空壳
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlType = sp.get("type");
    if (urlQ) setQ(urlQ);
    if (urlType) setType(urlType);
  }, []);

  const vendors = useMemo(
    () => ["all", ...Array.from(new Set(models.map((m) => m.vendor)))],
    [models],
  );

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    let out = models.filter((m) => {
      if (type !== "all" && m.type !== type) return false;
      if (openness !== "all" && m.openness !== openness) return false;
      if (vendor !== "all" && m.vendor !== vendor) return false;
      if (!kw) return true;
      return [m.name, m.vendor, m.summary, m.tags.join(" "), modelTypeLabels[m.type]]
        .join(" ")
        .toLowerCase()
        .includes(kw);
    });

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
  }, [models, q, type, openness, vendor, sort]);

  const active =
    (type !== "all" ? 1 : 0) +
    (openness !== "all" ? 1 : 0) +
    (vendor !== "all" ? 1 : 0);

  return (
    <div>
      {/* 搜索 + 排序 */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="按名称、厂商、标签搜索…"
            className="h-11 w-full rounded-xl border border-line bg-panel pl-10 pr-9 text-[13.5px] outline-none transition placeholder:text-dim focus:border-brand/50 focus:bg-panel-2"
          />
          {q && (
            <button
              onClick={() => setQ("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dim hover:text-fg"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          <select
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            className="h-11 rounded-xl border border-line bg-panel px-3 text-[13px] text-muted outline-none focus:border-brand/50"
          >
            {vendors.map((v) => (
              <option key={v} value={v}>
                {v === "all" ? "全部厂商" : v}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-11 rounded-xl border border-line bg-panel px-3 text-[13px] text-muted outline-none focus:border-brand/50"
          >
            <option value="default">最新代优先</option>
            <option value="new">最近更新</option>
            <option value="context">上下文从大到小</option>
          </select>
        </div>
      </div>

      {/* 筛选 chips */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-[11.5px] text-dim">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          类型
        </span>
        <Chip active={type === "all"} onClick={() => setType("all")}>
          全部
        </Chip>
        {modelTypeOptions.map((o) => (
          <Chip key={o.value} active={type === o.value} onClick={() => setType(o.value)}>
            {o.label}
          </Chip>
        ))}

        <span className="ml-3 mr-1 text-[11.5px] text-dim">开源状态</span>
        <Chip active={openness === "all"} onClick={() => setOpenness("all")}>
          不限
        </Chip>
        <Chip active={openness === "open"} onClick={() => setOpenness("open")}>
          开源
        </Chip>
        <Chip active={openness === "closed"} onClick={() => setOpenness("closed")}>
          闭源
        </Chip>
      </div>

      <div className="mt-6 flex items-center justify-between text-[12px] text-dim">
        <span>
          共 <span className="font-mono text-fg">{list.length}</span> 个模型
          {active > 0 && ` · ${active} 项筛选生效`}
        </span>
        {(q || active > 0) && (
          <button
            onClick={() => {
              setQ("");
              setType("all");
              setOpenness("all");
              setVendor("all");
            }}
            className="hover:text-fg"
          >
            重置
          </button>
        )}
      </div>

      {list.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-[13.5px] text-muted">没有匹配的模型</p>
          <p className="mt-1 text-[12px] text-dim">试试更短的关键词，或清空筛选</p>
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
      className={
        active
          ? "rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-[12px] text-brand transition"
          : "rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-muted transition hover:border-brand/30 hover:text-fg"
      }
    >
      {children}
    </button>
  );
}
