"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, Download, Plus, X } from "lucide-react";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { Model } from "@/lib/types";
import { modelTypeLabels } from "@/data/models";
import { formatContext } from "@/lib/format";
import { formatPerMillion, parsePrice } from "@/lib/price";

const MAX = 4;

/** 读取当前主题的 CSS 变量，让导出的 PNG 跟随深浅色主题 */
function themeColor(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

/** 新一代优先，已停用垫底 */
function byNewest(a: Model, b: Model) {
  const rank = (m: Model) => (m.tags.includes("已停用") ? 1 : 0);
  return rank(a) - rank(b) || b.releaseDate.localeCompare(a.releaseDate);
}

type Dir = "high" | "low";

type Row = {
  label: string;
  render: (m: Model, best: boolean) => React.ReactNode;
  metric?: {
    get: (m: Model) => number | null;
    /** 同组才可比（例如价格按币种分组，美元和人民币不能直接比大小） */
    group?: (m: Model) => string | null;
    dir: Dir;
  };
};

/** 找出最优的下标集合；全相同或不足两项时不高亮 */
function bestSet(values: (number | null)[], dir: Dir) {
  const nums = values.filter((v): v is number => v != null);
  if (nums.length < 2) return new Set<number>();
  if (new Set(nums).size === 1) return new Set<number>();
  const target = dir === "high" ? Math.max(...nums) : Math.min(...nums);
  const out = new Set<number>();
  values.forEach((v, i) => {
    if (v === target) out.add(i);
  });
  return out;
}

export function CompareBoard({ models }: { models: Model[] }) {
  const newest = [...models].sort(byNewest);
  const [selected, setSelected] = useState<string[]>(newest.slice(0, 3).map((m) => m.slug));

  // 静态导出下页面不能读 searchParams，所以预选在客户端从 ?m= 取（详情页「同代竞品」的入口用这个）
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("m");
    if (!raw) return;
    const slugs = raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => models.some((m) => m.slug === s))
      .slice(0, MAX);
    if (slugs.length) setSelected(slugs);
  }, [models]);
  const [q, setQ] = useState("");
  const [exporting, setExporting] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  /** 给导出的表格加页眉（站点名 + 日期）与页脚（来源链接），避免发出去看不出处 */
  const stampImage = async (dataUrl: string, dateLabel: string, slugs: string[]) => {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("表格位图加载失败"));
      img.src = dataUrl;
    });

    // dataUrl 已经是 2 倍图，下面的字号与留白都按 2x 画布写
    const headH = 140;
    const footH = 84;
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = headH + img.height + footH;
    const ctx = c.getContext("2d");
    if (!ctx) return dataUrl;

    const ink = themeColor("--color-ink", "#08080a");
    const fg = themeColor("--color-fg", "#eceef2");
    const muted = themeColor("--color-muted", "#8d919c");
    const dim = themeColor("--color-dim", "#808590");
    const line = themeColor("--color-line", "#26272e");
    const brand = themeColor("--color-brand", "#6ee7ff");

    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, c.width, c.height);

    // 顶部左侧品牌色竖条
    ctx.fillStyle = brand;
    ctx.fillRect(48, 40, 6, 56);

    ctx.fillStyle = fg;
    ctx.font =
      "700 40px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', 'Microsoft YaHei', sans-serif";
    ctx.fillText("模型罗盘 · 模型对比", 68, 78);

    ctx.fillStyle = muted;
    ctx.font = "22px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText(`Model Compass · ${slugs.length} 个模型 · ${dateLabel}`, 68, 110);

    ctx.drawImage(img, 0, headH);

    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, headH + img.height + 26);
    ctx.lineTo(c.width - 48, headH + img.height + 26);
    ctx.stroke();

    ctx.fillStyle = dim;
    ctx.font = "20px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText("dao-ai.github.io/model-compass", 48, headH + img.height + 58);
    ctx.textAlign = "right";
    ctx.fillText("价格按每百万 tokens 折算 · 跑分仅收录有出处的数值", c.width - 48, headH + img.height + 58);
    ctx.textAlign = "left";

    return c.toDataURL("image/png");
  };

  const exportPng = async () => {
    const node = tableRef.current;
    if (!node || exporting) return;
    setExporting(true);
    try {
      const raw = await toPng(node, {
        width: node.scrollWidth,
        height: node.scrollHeight,
        pixelRatio: 2,
        backgroundColor: themeColor("--color-ink", "#08080a"),
        style: { overflow: "visible" },
        // 导出图里不要「移除」这种纯交互元素
        filter: (el) => !(el instanceof Element && el.classList.contains("no-export")),
      });
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
      const dateLabel = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const dataUrl = await stampImage(raw, dateLabel, selected).catch(() => raw);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `模型罗盘-模型对比-${stamp}.png`;
      a.click();
    } catch (err) {
      console.error(err);
      alert("导出失败，可先直接截图，或稍后重试");
    } finally {
      setExporting(false);
    }
  };

  const picked = selected
    .map((s) => models.find((m) => m.slug === s))
    .filter(Boolean) as Model[];

  const pool = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return [...models]
      .sort(byNewest)
      .filter((m) => {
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

  const priceCell = (m: Model, kind: "in" | "out", best = false) => {
    const p = parsePrice(kind === "in" ? m.priceIn : m.priceOut);
    // 高亮态只留主数值（原文放 title 里），否则原文小字会把描边框撑破
    if (best) {
      return (
        <span title={p.raw || undefined} className="font-mono text-label font-semibold">
          {formatPerMillion(p)}
        </span>
      );
    }
    return (
      <span title={p.raw || undefined}>
        <span className="font-mono text-label text-fg/90">{formatPerMillion(p)}</span>
        {p.kind === "token" && (
          <span className="ml-1.5 text-caption text-dim">{p.raw.replace(/^约\s*/, "")}</span>
        )}
      </span>
    );
  };

  const rows: Row[] = [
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
      render: (m, best) => (
        <span className={best ? "font-mono font-semibold" : "font-mono"}>
          {formatContext(m.context)}
        </span>
      ),
      metric: { get: (m) => m.context ?? null, dir: "high" },
    },
    {
      label: "输入价格",
      render: (m, best) => priceCell(m, "in", best),
      metric: {
        get: (m) => {
          const p = parsePrice(m.priceIn);
          return p.kind === "token" ? p.perMillion : null;
        },
        group: (m) => {
          const p = parsePrice(m.priceIn);
          return p.kind === "token" ? p.currency : null;
        },
        dir: "low",
      },
    },
    {
      label: "输出价格",
      render: (m, best) => priceCell(m, "out", best),
      metric: {
        get: (m) => {
          const p = parsePrice(m.priceOut);
          return p.kind === "token" ? p.perMillion : null;
        },
        group: (m) => {
          const p = parsePrice(m.priceOut);
          return p.kind === "token" ? p.currency : null;
        },
        dir: "low",
      },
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
              className="rounded border border-line bg-panel-2 px-1.5 py-0.5 text-caption text-muted"
            >
              {t}
            </span>
          ))}
        </div>
      ),
    },
  ];

  const highlightOf = (row: Row) => {
    const metric = row.metric;
    if (!metric) return new Set<number>();
    const vals = picked.map(metric.get);
    if (metric.group) {
      const groups = Array.from(
        new Set(picked.map((m, i) => (vals[i] == null ? null : metric.group!(m))).filter(Boolean)),
      );
      if (groups.length > 1) return new Set<number>(); // 跨组不可比
    }
    return bestSet(vals, metric.dir);
  };

  // 跑分：取已选模型涉及的所有评测名，缺项的显示 —
  const benchNames = Array.from(
    new Set(picked.flatMap((m) => m.benchmarks?.map((b) => b.name) ?? [])),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* 选择面板 */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="flex items-center justify-between">
            <span className="text-label uppercase tracking-widest text-dim">
              已选 {selected.length}/{MAX}
            </span>
            {selected.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setSelected([])}
                aria-label="清空已选模型"
                className="h-auto px-1 text-dim"
              >
                清空
              </Button>
            )}
          </div>

          {/* Command 只负责键盘导航与选中态，模糊过滤由上面的 pool 自己做（要匹配厂商标签、按新一代排序） */}
          <div className="mt-3 overflow-hidden rounded-xl border border-line bg-ink focus-within:border-brand/50">
            <Command shouldFilter={false} label="搜索可加入对比的模型">
              <CommandInput
                value={q}
                onValueChange={setQ}
                placeholder="搜索可加入的模型…"
              />
              {/* cmdk 1.1.1 的 listbox 名不是走 aria-label 而是 CommandList 的 label prop
                  （源码里 `label = "Suggestions"` 后又硬写 `"aria-label": label`），
                  所以要在 label 上给中文，直接传 aria-label 会被它覆盖掉 */}
              <CommandList label="可加入对比的模型" className="max-h-[420px]">
                <CommandEmpty>没有更多可加入的模型</CommandEmpty>
                {pool.map((m) => (
                  <CommandItem
                    key={m.slug}
                    value={m.slug}
                    disabled={selected.length >= MAX}
                    onSelect={() => toggle(m.slug)}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-note">{m.name}</span>
                      <span className="block truncate text-caption text-dim">
                        {m.vendor}
                      </span>
                    </span>
                    <Plus className="size-3.5 shrink-0 text-dim" />
                  </CommandItem>
                ))}
              </CommandList>
            </Command>
          </div>
        </div>
      </aside>

      {/* 对比表 */}
      {picked.length === 0 ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-dashed border-line">
          <p className="text-note text-muted">从左侧选择 2–4 个模型开始对比</p>
        </div>
      ) : (
        <div className="min-w-0">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-label text-dim">
              共 {picked.length} 个模型 · 青色描边为最优项
            </span>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={exportPng}
              disabled={exporting}
            >
              <Download data-icon="inline-start" />
              {exporting ? "导出中…" : "导出为图片"}
            </Button>
          </div>
          <p className="mb-2 text-caption text-dim md:hidden">
            ← 左右滑动查看全部模型，维度列已固定
          </p>
          <div
            ref={tableRef}
            tabIndex={0}
            role="region"
            aria-label="模型对比表，可左右滚动查看"
            className="table-scroll overflow-auto rounded-xl border border-line bg-panel"
          >
          <table className="w-full min-w-[640px] text-left">
            <caption className="sr-only">模型横向对比表</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="sticky left-0 top-0 z-30 w-28 border-r border-line bg-panel p-3 md:p-4 align-top text-label font-normal uppercase tracking-widest text-dim">
                  维度
                </th>
                {picked.map((m) => (
                  <th scope="col"
                    key={m.slug}
                    className="sticky top-0 z-20 bg-panel p-3 md:p-4 align-top"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/models/${m.slug}`}
                        className="text-body font-semibold hover:text-brand"
                      >
                        {m.name}
                      </Link>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => toggle(m.slug)}
                        className="no-export mt-0.5 text-dim hover:text-fg"
                        aria-label="移除"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const hl = highlightOf(r);
                return (
                  <tr
                    key={r.label}
                    className={i % 2 === 0 ? "bg-transparent" : "bg-stripe"}
                  >
                    <th scope="row"
                      className={`sticky left-0 z-10 border-r border-line p-3 md:p-4 text-left text-label font-normal text-dim ${
                        i % 2 === 0 ? "bg-panel" : "bg-stripe"
                      }`}
                    >
                      {r.label}
                    </th>
                    {picked.map((m, idx) => {
                      const best = hl.has(idx);
                      return (
                        <td
                          key={m.slug}
                          className="p-3 md:p-4 align-top text-note text-fg/90"
                        >
                          {best ? (
                            <span className="inline-flex items-center rounded-md border border-brand/60 bg-brand/10 px-1.5 py-0.5 font-semibold text-brand">
                              {r.render(m, true)}
                            </span>
                          ) : (
                            r.render(m, false)
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {benchNames.length > 0 && (
                <>
                  <tr className="border-t border-line bg-panel-2/50">
                    <th scope="colgroup"
                      colSpan={picked.length + 1}
                      className="px-4 py-2 text-left text-caption font-normal uppercase tracking-widest text-dim"
                    >
                      跑分（仅列有出处的数值，悬停看来源；最高分描边）
                    </th>
                  </tr>
                  {benchNames.map((name) => {
                    const best = Math.max(
                      ...picked.map(
                        (m) => m.benchmarks?.find((b) => b.name === name)?.score ?? 0,
                      ),
                    );
                    const tie = picked.filter(
                      (m) => m.benchmarks?.find((b) => b.name === name)?.score === best,
                    ).length;
                    return (
                      <tr key={name} className="bg-ink/30">
                        <th scope="row" className="sticky left-0 z-10 border-r border-line bg-stripe p-3 md:p-4 text-left text-label font-normal text-dim">
                          {name}
                        </th>
                        {picked.map((m) => {
                          const b = m.benchmarks?.find((x) => x.name === name);
                          if (!b) {
                            return (
                              <td key={m.slug} className="p-3 md:p-4 text-label text-dim">
                                —
                              </td>
                            );
                          }
                          const isBest = best > 0 && b.score === best && tie < picked.length;
                          return (
                            <td
                              key={m.slug}
                              className="p-3 md:p-4 align-top"
                              title={`${b.source ?? ""}${b.asOf ? " · " + b.asOf : ""}`}
                            >
                              <span className="flex items-center gap-2">
                                <span
                                  className={
                                    isBest
                                      ? "inline-flex items-center rounded-md border border-brand/60 bg-brand/10 px-1.5 py-0.5 font-mono text-note font-semibold text-brand"
                                      : "font-mono text-note text-fg/90"
                                  }
                                >
                                  {b.score}
                                  {b.unit ? b.unit : ""}
                                </span>
                                <span className="hidden h-1 w-14 overflow-hidden rounded-full bg-line sm:block">
                                  <span
                                    className={
                                      isBest
                                        ? "block h-full rounded-full bg-brand"
                                        : "block h-full rounded-full bg-brand/50"
                                    }
                                    style={{
                                      width: `${best ? Math.max(2, Math.round((b.score / best) * 100)) : 0}%`,
                                    }}
                                  />
                                </span>
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </>
              )}
              <tr className="border-t border-line">
                <th scope="row" className="sticky left-0 z-10 border-r border-line bg-panel p-3 md:p-4 text-left text-label font-normal text-dim">
                  定位
                </th>
                {picked.map((m) => (
                  <td
                    key={m.slug}
                    className="p-3 md:p-4 align-top text-label leading-relaxed text-muted"
                  >
                    {m.summary}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          </div>
        </div>
      )}

      <div className="lg:col-span-2 lg:pl-[304px]">
        <p className="flex items-start gap-2 text-label leading-relaxed text-dim">
          <Check className="mt-0.5 h-3 w-3 shrink-0 text-brand/60" />
          对比维度取统一口径，价格折算为每百万 tokens（不做汇率换算，跨币种不比较大小）；跑分只收录有明确出处的数值，
          青色描边为该行最优项（得分最高 / 价格最低 / 上下文最大），数值并列或只有一项时不描边。
          不同榜单题集与版本可能不同，仅用于定位判断，不构成采购建议。
        </p>
      </div>
    </div>
  );
}
