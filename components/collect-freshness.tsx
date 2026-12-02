"use client";

import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";

/** 采集计划为每 12 小时一次，超过 18 小时视为异常 */
const WARN_HOURS = 14;
const STALE_HOURS = 18;

function humanize(ms: number) {
  if (ms < 0) return "刚刚";
  const mins = Math.floor(ms / 60_000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const rest = mins % 60;
  if (days > 0) return `${days} 天 ${hours} 小时`;
  if (hours > 0) return `${hours} 小时 ${rest} 分`;
  return `${rest} 分钟`;
}

/**
 * 距上次采集多久。静态导出下页面在构建时生成，时间必须到浏览器里算，
 * 否则显示的是构建那一刻的差值，永远不会变。
 */
export function CollectFreshness({ updatedAt }: { updatedAt: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const ts = Date.parse(updatedAt);
  const absolute = updatedAt ? updatedAt.slice(0, 16).replace("T", " ") : "未运行";

  if (!updatedAt || Number.isNaN(ts)) {
    return <span className="font-mono text-red-400">未运行</span>;
  }

  // 服务端与首次客户端渲染保持一致，挂载后再补相对时间
  if (now === null) {
    return <span className="font-mono text-fg/85">{absolute}</span>;
  }

  const elapsed = now - ts;
  const hours = elapsed / 3_600_000;
  const stale = hours >= STALE_HOURS;
  const warn = hours >= WARN_HOURS;
  const tone = stale ? "text-red-400" : warn ? "text-closed" : "text-fg/70";

  return (
    <>
      <span className={stale ? "font-mono text-red-400" : "font-mono text-fg/85"}>
        {absolute}
      </span>
      <span className={`font-mono ${tone}`}> · {humanize(elapsed)}前</span>
      {stale && (
        <span className="ml-2 inline-flex items-center gap-1 text-[12px] text-red-400">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          采集已超时，定时任务可能未触发
        </span>
      )}
    </>
  );
}
