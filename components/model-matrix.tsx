import Link from "next/link";
import type { Model } from "@/lib/types";
import { formatContext } from "@/lib/format";
import { formatPerMillion, parsePrice, priceScale } from "@/lib/price";

function Row({ m, current, max }: { m: Model; current: boolean; max: number }) {
  const pin = parsePrice(m.priceIn);
  const pout = parsePrice(m.priceOut);
  return (
    <tr
      className={
        current
          ? "bg-brand/10 text-fg"
          : "text-muted transition hover:bg-panel-2/60"
      }
    >
      <td className="whitespace-nowrap py-2.5 pl-3 pr-4">
        {current ? (
          <span className="font-medium text-fg">{m.name}</span>
        ) : (
          <Link href={`/models/${m.slug}`} className="hover:text-brand">
            {m.name}
          </Link>
        )}
        <span className="ml-1.5 text-[11px] text-dim">{m.releaseDate}</span>
      </td>
      <td className="whitespace-nowrap px-3 py-2.5">
        <PriceCell p={pin} max={max} />
      </td>
      <td className="whitespace-nowrap px-3 py-2.5">
        <PriceCell p={pout} max={max} />
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[12px]">
        {formatContext(m.context)}
      </td>
      <td className="whitespace-nowrap px-3 py-2.5 text-[12px]">
        {m.openness === "open" ? "开源" : "闭源"}
      </td>
    </tr>
  );
}

function PriceCell({ p, max }: { p: ReturnType<typeof parsePrice>; max: number }) {
  if (p.kind === "other") {
    return <span className="text-[12px] text-dim">{p.label}</span>;
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono text-[12px]">{formatPerMillion(p)}</span>
      <span className="hidden h-1 w-16 overflow-hidden rounded-full bg-line sm:block">
        <span
          className="block h-full rounded-full bg-brand/60"
          style={{ width: `${priceScale(p, max)}%` }}
        />
      </span>
    </span>
  );
}

export function PriceSpecTable({
  current,
  peers,
}: {
  current: Model;
  peers: Model[];
}) {
  const rows = [current, ...peers.filter((p) => p.slug !== current.slug)];
  const nums = rows
    .flatMap((m) => [parsePrice(m.priceIn), parsePrice(m.priceOut)])
    .filter((p): p is Extract<ReturnType<typeof parsePrice>, { kind: "token" }> => p.kind === "token")
    .map((p) => p.perMillion);
  const max = nums.length ? Math.max(...nums) : 0;

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-panel">
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead>
          <tr className="border-b border-line text-[11.5px] uppercase tracking-widest text-dim">
            <th className="py-2.5 pl-3 pr-4 font-normal">模型</th>
            <th className="px-3 py-2.5 font-normal">输入 / 百万 tokens</th>
            <th className="px-3 py-2.5 font-normal">输出 / 百万 tokens</th>
            <th className="px-3 py-2.5 font-normal">上下文</th>
            <th className="px-3 py-2.5 font-normal">开源状态</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">
          {rows.map((m) => (
            <Row key={m.slug} m={m} current={m.slug === current.slug} max={max} />
          ))}
        </tbody>
      </table>
      <p className="border-t border-line/60 px-3 py-2 text-[11px] text-dim">
        统一折算为每百万 tokens 便于横向比较；人民币与美元不做汇率换算，条形长度仅在同币种内有意义。
      </p>
    </div>
  );
}

export function BenchTable({
  current,
  pool,
}: {
  current: Model;
  pool: Model[];
}) {
  const names = Array.from(new Set((current.benchmarks ?? []).map((b) => b.name)));
  if (!names.length) return null;

  // 行：在当前模型涉及的评测里有成绩的型号，按首个评测分数排序，最多 8 行
  const rows = pool
    .filter((m) => m.benchmarks?.some((b) => names.includes(b.name)))
    .sort((a, b) => {
      const score = (m: Model) => m.benchmarks?.find((b) => b.name === names[0])?.score ?? -1;
      return score(b) - score(a);
    })
    .slice(0, 8)
    .sort((a, b) => (a.slug === current.slug ? -1 : b.slug === current.slug ? 1 : 0));
  const maxOf = (name: string) =>
    Math.max(
      0,
      ...rows.map((m) => m.benchmarks?.find((b) => b.name === name)?.score ?? 0),
    );

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-panel">
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead>
          <tr className="border-b border-line text-[11.5px] uppercase tracking-widest text-dim">
            <th className="py-2.5 pl-3 pr-4 font-normal">模型</th>
            {names.map((n) => (
              <th key={n} className="whitespace-nowrap px-3 py-2.5 font-normal">
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">
          {rows.map((m) => (
            <tr
              key={m.slug}
              className={m.slug === current.slug ? "bg-brand/10" : "text-muted"}
            >
              <td className="whitespace-nowrap py-2.5 pl-3 pr-4">
                {m.slug === current.slug ? (
                  <span className="font-medium text-fg">{m.name}</span>
                ) : (
                  <Link href={`/models/${m.slug}`} className="hover:text-brand">
                    {m.name}
                  </Link>
                )}
              </td>
              {names.map((n) => {
                const b = m.benchmarks?.find((x) => x.name === n);
                if (!b) return <td key={n} className="px-3 py-2.5 text-dim">—</td>;
                const pct = maxOf(n) ? Math.round((b.score / maxOf(n)) * 100) : 0;
                return (
                  <td key={n} className="whitespace-nowrap px-3 py-2.5" title={`${b.source ?? ""}${b.asOf ? " · " + b.asOf : ""}`}>
                    <span className="inline-flex items-center gap-2">
                      <span className="font-mono text-[12px] text-fg/90">
                        {b.score}
                        {b.unit && b.unit !== "Elo" ? b.unit : ""}
                      </span>
                      <span className="hidden h-1 w-14 overflow-hidden rounded-full bg-line sm:block">
                        <span
                          className="block h-full rounded-full bg-brand/70"
                          style={{ width: `${Math.max(2, pct)}%` }}
                        />
                      </span>
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-line/60 px-3 py-2 text-[11px] text-dim">
        分数为各评测常用口径，不同来源的题集与版本可能不一致；仅收录有明确出处的数值。
      </p>
    </div>
  );
}
