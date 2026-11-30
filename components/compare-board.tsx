"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Plus, X } from "lucide-react";
import type { Model } from "@/lib/types";
import { modelTypeLabels } from "@/data/models";
import { formatContext } from "@/lib/format";

const MAX = 4;

export function CompareBoard({ models }: { models: Model[] }) {
  const [selected, setSelected] = useState<string[]>(
    ["gpt-5", "claude-sonnet-4-5", "gemini-3-pro"].filter((s) =>
      models.some((m) => m.slug === s),
    ),
  );
  const [q, setQ] = useState("");

  const picked = selected
    .map((s) => models.find((m) => m.slug === s))
    .filter(Boolean) as Model[];

  const pool = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return models.filter((m) => {
      if (selected.includes(m.slug)) return false;
      if (!kw) return true;
      return [m.name, m.vendor, m.tags.join(" ")]
        .join(" ")
        .toLowerCase()
        .includes(kw);
    });
  }, [models, q, selected]);

  const toggle = (slug: string) => {
    setSelected((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length >= MAX
          ? prev
          : [...prev, slug],
    );
  };

  const rows: { label: string; render: (m: Model) => React.ReactNode }[] = [
    { label: "厂商", render: (m) => m.vendor },
    { label: "类型", render: (m) => modelTypeLabels[m.type] },
    {
      label: "开源状态",
      render: (m) => (
        <span className={m.openness === "open" ? "text-open" : "text-closed"}>
          {m.openness === "open" ? "开源" : "闭源"}
        </span>
      ),
    },
    {
      label: "上下文",
      render: (m) => (
        <span className="font-mono">{formatContext(m.context)}</span>
      ),
    },
    {
      label: "输入价格",
      render: (m) => <span className="text-[12px]">{m.priceIn ?? "—"}</span>,
    },
    {
      label: "输出价格",
      render: (m) => <span className="text-[12px]">{m.priceOut ?? "—"}</span>,
    },
    { label: "发布", render: (m) => <span className="font-mono">{m.releaseDate}</span> },
    { label: "更新", render: (m) => <span className="font-mono">{m.updated}</span> },
    {
      label: "标签",
      render: (m) => (
        <div className="flex flex-wrap gap-1">
          {m.tags.map((t) => (
            <span
              key={t}
              className="rounded border border-line bg-panel-2 px-1.5 py-0.5 text-[10.5px] text-muted"
            >
              {t}
            </span>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* 选择面板 */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] uppercase tracking-widest text-dim">
              已选 {selected.length}/{MAX}
            </span>
            {selected.length > 0 && (
              <button
                onClick={() => setSelected([])}
                className="text-[11.5px] text-dim hover:text-fg"
              >
                清空
              </button>
            )}
          </div>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索可加入的模型…"
            className="mt-3 h-9 w-full rounded-lg border border-line bg-ink px-3 text-[12.5px] outline-none placeholder:text-dim focus:border-brand/50"
          />

          <div className="no-scrollbar mt-3 max-h-[420px] space-y-1 overflow-y-auto pr-1">
            {pool.map((m) => (
              <button
                key={m.slug}
                onClick={() => toggle(m.slug)}
                disabled={selected.length >= MAX}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-panel-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px]">{m.name}</span>
                  <span className="block truncate text-[10.5px] text-dim">
                    {m.vendor}
                  </span>
                </span>
                <Plus className="h-3.5 w-3.5 shrink-0 text-dim" />
              </button>
            ))}
            {pool.length === 0 && (
              <p className="px-1 py-6 text-center text-[12px] text-dim">没有更多可加入的模型</p>
            )}
          </div>
        </div>
      </aside>

      {/* 对比表 */}
      {picked.length === 0 ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-dashed border-line">
          <p className="text-[13px] text-muted">从左侧选择 2–4 个模型开始对比</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-panel">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-line">
                <th className="w-28 p-4 align-top text-[11.5px] font-normal uppercase tracking-widest text-dim">
                  维度
                </th>
                {picked.map((m) => (
                  <th key={m.slug} className="p-4 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/models/${m.slug}`}
                        className="text-[14px] font-semibold hover:text-brand"
                      >
                        {m.name}
                      </Link>
                      <button
                        onClick={() => toggle(m.slug)}
                        className="mt-0.5 text-dim hover:text-fg"
                        aria-label="移除"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={r.label}
                  className={i % 2 === 0 ? "bg-transparent" : "bg-ink/30"}
                >
                  <th className="p-4 text-left text-[12px] font-normal text-dim">
                    {r.label}
                  </th>
                  {picked.map((m) => (
                    <td
                      key={m.slug}
                      className="p-4 align-top text-[12.5px] text-fg/90"
                    >
                      {r.render(m)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-line">
                <th className="p-4 text-left text-[12px] font-normal text-dim">定位</th>
                {picked.map((m) => (
                  <td
                    key={m.slug}
                    className="p-4 align-top text-[12px] leading-relaxed text-muted"
                  >
                    {m.summary}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="lg:col-span-2 lg:pl-[304px]">
        <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-dim">
          <Check className="mt-0.5 h-3 w-3 shrink-0 text-brand/60" />
          对比维度取统一口径，价格随批量与缓存策略变化，仅用于定位判断，不构成采购建议。
        </p>
      </div>
    </div>
  );
}
