"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Rss, RefreshCw, Shuffle, ChevronDown, CalendarDays } from "lucide-react";
import { balanceItems } from "@/lib/balance";
import { monthLabel } from "@/lib/format";
import { newsCategoryLabels } from "@/data/news";
import type { NewsItem } from "@/lib/types";

const cats = ["all", "release", "industry", "paper", "tool"] as const;

/** 时间窗：默认只看最近 7 天，老条目折叠进「全部」 */
const WINDOWS = [
  { k: "7", label: "最近 7 天", days: 7 },
  { k: "30", label: "最近 30 天", days: 30 },
  { k: "all", label: "全部", days: 0 },
] as const;

/** 首屏条数与「加载更多」的步长 */
const STEP = 12;

type Stats = {
  total: number;
  manual: number;
  auto: number;
  okSources: number;
  totalSources: number;
};

/**
 * 资讯时间线。筛选与排序都在客户端完成：
 * 一是点击即时响应，不用整页刷新；二是静态导出后仍可用（URL 参数在浏览器里读）。
 */
export function NewsView({ items, stats }: { items: NewsItem[]; stats: Stats }) {
  const [cat, setCat] = useState<string>("all");
  const [src, setSrc] = useState<string>("all");
  const [order, setOrder] = useState<string>("balanced");
  const [win, setWin] = useState<string>("7");

  // 地址栏参数只作为初始值。
  // 不用 useSearchParams：它会让整页在静态导出时退出预渲染，页面只剩空壳。
  // ?id= 用于首页动态深链：强制展开全部时间窗并定位到该条目。
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setCat(p.get("cat") ?? "all");
    setSrc(p.get("src") ?? "all");
    setOrder(p.get("order") ?? "balanced");
    const deepId = p.get("id");
    setWin(deepId ? "all" : p.get("win") ?? "7");
    if (deepId) setShown(9999);
  }, []);

  // 深链定位：等条目渲染后滚动过去并短暂高亮
  useEffect(() => {
    const deepId = new URLSearchParams(window.location.search).get("id");
    if (!deepId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`news-${deepId}`);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-brand/60");
      window.setTimeout(() => {
        el.classList.remove("ring-2", "ring-brand/60");
      }, 2600);
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);

  const sorted = useMemo(
    () =>
      order === "time"
        ? [...items].sort((a, b) => b.date.localeCompare(a.date))
        : balanceItems(items, { window: 6 }),
    [items, order],
  );

  const list = useMemo(() => {
    let out = sorted;
    if (cat !== "all") out = out.filter((n) => n.category === cat);
    if (src === "auto") out = out.filter((n) => n.auto);
    if (src === "manual") out = out.filter((n) => !n.auto);
    return out;
  }, [sorted, cat, src]);

  /** 时间窗过滤：以浏览器当天为基准，静态页面也能算对 */
  const windowed = useMemo(() => {
    const cfg = WINDOWS.find((w) => w.k === win) ?? WINDOWS[0];
    if (!cfg.days) return list;
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - (cfg.days - 1));
    const key = cutoff.toISOString().slice(0, 10);
    return list.filter((n) => String(n.date).slice(0, 10) >= key);
  }, [list, win]);

  /** 首屏只渲染 STEP 条，其余按需展开 */
  const [shown, setShown] = useState(STEP);
  useEffect(() => {
    setShown(STEP);
  }, [cat, src, order, win]);

  const visible = useMemo(() => windowed.slice(0, shown), [windowed, shown]);
  const rest = windowed.length - visible.length;

  const groups = useMemo(() => {
    const map = new Map<string, NewsItem[]>();
    for (const n of visible) {
      const key = monthLabel(n.date);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(n);
    }
    return Array.from(map.entries());
  }, [visible]);

  /**
   * 点筛选：先改状态（页面立刻重排），再把当前条件写回地址栏。
   * 只动 query，不拼完整路径，免得子路径部署（/model-compass）下跳错地方。
   */
  const apply = (patch: { cat?: string; src?: string; order?: string; win?: string }) => {
    const next = { cat, src, order, win, ...patch };
    setCat(next.cat);
    setSrc(next.src);
    setOrder(next.order);
    setWin(next.win);

    const p = new URLSearchParams();
    if (next.cat !== "all") p.set("cat", next.cat);
    if (next.src !== "all") p.set("src", next.src);
    if (next.order !== "balanced") p.set("order", next.order);
    if (next.win !== "7") p.set("win", next.win);
    const str = p.toString();
    const base = window.location.pathname;
    window.history.replaceState(null, "", str ? `${base}?${str}` : base);
  };

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-line bg-panel/60 px-4 py-3 text-[11.5px] text-muted">
        <span className="inline-flex items-center gap-1.5 text-brand/90">
          <Rss className="h-3.5 w-3.5" />
          自动采集
        </span>
        <span className="text-line">|</span>
        <span>
          {stats.okSources}/{stats.totalSources} 源正常
        </span>
        <span className="text-line">|</span>
        <span>
          库存 {stats.total} 条（人工 {stats.manual} / 自动 {stats.auto}）
        </span>
        <Link
          href="/sources"
          className="ml-auto inline-flex items-center gap-1 text-brand/80 transition hover:text-brand"
        >
          <RefreshCw className="h-3 w-3" />
          源状态
        </Link>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-[11.5px] text-dim">
          <CalendarDays className="h-3.5 w-3.5" />
          时间窗
        </span>
        {WINDOWS.map((w) => (
          <button
            key={w.k}
            type="button"
            onClick={() => apply({ win: w.k })}
            className={
              win === w.k
                ? "rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-[12px] text-brand"
                : "rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-dim transition hover:border-brand/30 hover:text-fg"
            }
          >
            {w.label}
          </button>
        ))}
        {win !== "all" && (
          <span className="text-[11px] text-dim">
            只看 {WINDOWS.find((w) => w.k === win)?.label}内 ·{" "}
            <button
              type="button"
              onClick={() => apply({ win: "all" })}
              className="text-brand/80 hover:text-brand"
            >
              全部 {list.length} 条
            </button>
          </span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => apply({ cat: c })}
            className={
              cat === c
                ? "rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-[12px] text-brand"
                : "rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-muted transition hover:border-brand/30 hover:text-fg"
            }
          >
            {c === "all"
              ? "全部"
              : newsCategoryLabels[c as keyof typeof newsCategoryLabels]}
          </button>
        ))}
        <span className="mx-1 text-[11px] text-line">|</span>
        {[
          { k: "all", label: "全部来源" },
          { k: "auto", label: "仅自动" },
          { k: "manual", label: "仅人工" },
        ].map((o) => (
          <button
            key={o.k}
            type="button"
            onClick={() => apply({ src: o.k })}
            className={
              src === o.k
                ? "rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-[12px] text-brand"
                : "rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-dim transition hover:border-brand/30 hover:text-fg"
            }
          >
            {o.label}
          </button>
        ))}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 text-[11.5px] text-dim">
          <Shuffle className="h-3.5 w-3.5" />
          排序
        </span>
        {[
          { k: "balanced", label: "来源均衡" },
          { k: "time", label: "纯时间序" },
        ].map((o) => (
          <button
            key={o.k}
            type="button"
            onClick={() => apply({ order: o.k })}
            className={
              order === o.k
                ? "rounded-full border border-brand/40 bg-brand/15 px-3 py-1 text-[12px] text-brand"
                : "rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-dim transition hover:border-brand/30 hover:text-fg"
            }
          >
            {o.label}
          </button>
        ))}
        <span className="ml-1 text-[11px] text-dim">
          {order === "time"
            ? "严格按发布时间倒序"
            : "以时间为主，同一来源不连续、同一分类不超过 2 条"}
        </span>
      </div>

      <div className="mt-10 space-y-10">
        {groups.map(([month, group]) => (
          <section key={month}>
            <h2 className="mb-3 text-[12px] uppercase tracking-widest text-dim">{month}</h2>
            <div className="relative space-y-3 border-l border-line/70 pl-5">
              {group.map((n) => (
                <article
                  key={n.id}
                  id={`news-${n.id}`}
                  className="relative scroll-mt-24 rounded-xl border border-line bg-panel p-4 transition hover:border-brand/30"
                >
                  <span className="absolute -left-[25px] top-6 h-1.5 w-1.5 rounded-full bg-brand/70" />
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                    <span className="font-mono text-dim">{n.date}</span>
                    <span className="rounded border border-line px-1.5 py-0.5 text-muted">
                      {newsCategoryLabels[n.category]}
                    </span>
                    {n.auto && (
                      <span className="rounded border border-brand/25 bg-brand/10 px-1.5 py-0.5 text-[10.5px] text-brand/90">
                        自动
                      </span>
                    )}
                    {n.titleZh && (
                      <span className="rounded border border-line px-1.5 py-0.5 text-[10.5px] text-muted">
                        中译
                      </span>
                    )}
                    <span className="text-dim">{n.source}</span>
                  </div>
                  <h3 className="mt-2 text-[14.5px] font-medium leading-snug">
                    {n.titleZh ?? n.title}
                  </h3>
                  {n.titleZh && n.titleZh !== n.title && (
                    <p className="mt-1 text-[11.5px] leading-snug text-dim">{n.title}</p>
                  )}
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                    {n.summaryZh ?? n.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {n.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded border border-line bg-panel-2 px-1.5 py-0.5 text-[10.5px] text-muted"
                      >
                        {t}
                      </span>
                    ))}
                    {n.link && (
                      <a
                        href={n.link}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto text-[11.5px] text-brand/80 hover:text-brand"
                      >
                        原文 →
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>

      {rest > 0 && (
        <div className="mt-8 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setShown((v) => v + STEP)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-4 py-2 text-[12.5px] text-muted transition hover:border-brand/40 hover:text-brand"
          >
            <ChevronDown className="h-3.5 w-3.5" />
            加载更多（还有 {rest} 条）
          </button>
          <span className="text-[11px] text-dim">
            已显示 {visible.length} / {windowed.length} 条
          </span>
        </div>
      )}

      {windowed.length > 0 && rest === 0 && windowed.length > STEP && (
        <div className="mt-8 text-center text-[11px] text-dim">
          已全部显示，共 {windowed.length} 条
        </div>
      )}

      {list.length > 0 && windowed.length === 0 && (
        <div className="mt-10 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-[13px] text-muted">
            {WINDOWS.find((w) => w.k === win)?.label ?? "最近 7 天"}内没有新内容
          </p>
          <p className="mt-1 text-[12px] text-dim">
            <button
              type="button"
              onClick={() => apply({ win: "all" })}
              className="text-brand/80 hover:text-brand"
            >
              展开全部 {list.length} 条历史资讯 →
            </button>
          </p>
        </div>
      )}

      {list.length === 0 && (
        <div className="mt-10 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-[13px] text-muted">这个分类下还没有内容</p>
          <p className="mt-1 text-[12px] text-dim">换个分类，或等下一次采集</p>
        </div>
      )}
    </>
  );
}
