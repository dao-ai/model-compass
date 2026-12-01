"use client";

import { useMemo, useState, useEffect } from "react";
import { Search, X } from "lucide-react";
import type { AgentProduct } from "@/lib/types";
import { agentCategoryOptions, categoryLabels, pricingLabels } from "@/data/agents";
import { AgentCard } from "@/components/agent-card";

export function AgentsExplorer({ agents }: { agents: AgentProduct[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [pricing, setPricing] = useState("all");

  // 不用 useSearchParams：它会导致静态导出整页退出预渲染
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlCat = sp.get("category");
    if (urlQ) setQ(urlQ);
    if (urlCat) setCategory(urlCat);
  }, []);

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return agents.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (pricing !== "all" && a.pricing !== pricing) return false;
      if (!kw) return true;
      return [
        a.name,
        a.vendor,
        a.summary,
        a.tags.join(" "),
        categoryLabels[a.category],
      ]
        .join(" ")
        .toLowerCase()
        .includes(kw);
    });
  }, [agents, q, category, pricing]);

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜产品名或场景，例如 剪辑 / 编程 / 工作流…"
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

      <div className="mt-4 flex flex-wrap gap-2">
        <Chip active={category === "all"} onClick={() => setCategory("all")}>
          全部场景
        </Chip>
        {agentCategoryOptions.map((o) => (
          <Chip
            key={o.value}
            active={category === o.value}
            onClick={() => setCategory(o.value)}
          >
            {o.label}
          </Chip>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-[11.5px] text-dim">付费模式</span>
        <Chip active={pricing === "all"} onClick={() => setPricing("all")} subtle>
          不限
        </Chip>
        {Object.entries(pricingLabels).map(([k, label]) => (
          <Chip key={k} active={pricing === k} onClick={() => setPricing(k)} subtle>
            {label}
          </Chip>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 text-[12px] text-dim">
        <span>
          共 <span className="font-mono text-fg">{list.length}</span> 个产品
        </span>
        <span className="text-[11px]">
          Agent 是持续迭代的在线产品，不标「上一代 / 已停用」
        </span>
      </div>

      {list.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-[13.5px] text-muted">没有匹配的产品</p>
          <p className="mt-1 text-[12px] text-dim">换个场景，或清空关键词</p>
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
      className={
        active
          ? "rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-[12px] text-brand transition"
          : `rounded-full border border-line bg-panel px-3 py-1 text-[12px] transition hover:border-brand/30 hover:text-fg ${
              subtle ? "text-dim" : "text-muted"
            }`
      }
    >
      {children}
    </button>
  );
}
