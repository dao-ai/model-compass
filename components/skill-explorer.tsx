"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { Skill, SkillCategory } from "@/lib/types";
import { skillCategoryLabels, skillCategoryOptions } from "@/data/skills";
import { SkillCard } from "@/components/skill-card";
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

type SortKey = "recommended" | "stars" | "updated" | "name";

const sortLabels: Record<SortKey, string> = {
  recommended: "新手推荐优先",
  stars: "Stars 从高到低",
  updated: "最近更新",
  name: "按名称 A–Z",
};

function syncUrl(next: { q?: string; category?: string; text?: string; sort?: string }) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const apply = (key: string, value: string | undefined, defaults: string[]) => {
    if (!value || defaults.includes(value)) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  };
  if ("q" in next) apply("q", next.q, [""]);
  if ("category" in next) apply("category", next.category, ["all"]);
  if ("text" in next) apply("text", next.text, ["all"]);
  if ("sort" in next) apply("sort", next.sort, ["recommended"]);
  const qs = url.searchParams.toString();
  window.history.replaceState(null, "", `${url.pathname}${qs ? `?${qs}` : ""}${url.hash}`);
}

export function SkillExplorer({ skills }: { skills: Skill[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [textOnly, setTextOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("recommended");

  // 不用 useSearchParams：它会导致静态导出整页退出预渲染
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlCat = sp.get("category");
    const urlText = sp.get("text");
    const urlSort = sp.get("sort");
    if (urlQ) setQ(urlQ);
    if (urlCat && skillCategoryOptions.some((o) => o.value === urlCat)) {
      setCategory(urlCat);
    }
    if (urlText === "1") setTextOnly(true);
    if (urlSort && urlSort in sortLabels) setSort(urlSort as SortKey);
  }, []);

  const categoryOptions = useMemo(
    () => skillCategoryOptions.filter((o) => skills.some((s) => s.category === o.value)),
    [skills],
  );

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const out = skills.filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (textOnly && s.risk.length > 0) return false;
      if (!kw) return true;
      return [
        s.name,
        s.author,
        s.repo,
        s.summary,
        s.tags.join(" "),
        s.useCases.join(" "),
        s.triggers.join(" "),
        skillCategoryLabels[s.category],
        s.slug,
      ]
        .join(" ")
        .toLowerCase()
        .includes(kw);
    });
    if (sort === "name") {
      out.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
    } else if (sort === "stars") {
      out.sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0));
    } else if (sort === "updated") {
      out.sort((a, b) => String(b.repoPushedAt ?? "").localeCompare(String(a.repoPushedAt ?? "")));
    } else {
      const rank = (s: Skill) => (s.starter ? 0 : s.official ? 1 : 2);
      out.sort((a, b) => rank(a) - rank(b) || (b.stars ?? 0) - (a.stars ?? 0));
    }
    return out;
  }, [skills, q, category, textOnly, sort]);

  const active = (q.trim() ? 1 : 0) + (category !== "all" ? 1 : 0) + (textOnly ? 1 : 0);

  const resetAll = () => {
    setQ("");
    setCategory("all");
    setTextOnly(false);
    setSort("recommended");
    syncUrl({ q: "", category: "all", text: "all", sort: "recommended" });
  };

  return (
    <div id="skills">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
          <input
            type="search"
            aria-label="搜索 Skills"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              syncUrl({ q: e.target.value });
            }}
            placeholder="搜名字或用途，例如 PDF / 写作 / 图表 / 去 AI 味…"
            className="h-11 w-full rounded-xl border border-line bg-panel pl-10 pr-9 text-note outline-none transition placeholder:text-dim focus:border-brand/50 focus:bg-panel-2"
          />
          {q && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => {
                setQ("");
                syncUrl({ q: "" });
              }}
              aria-label="清空搜索"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-dim hover:text-fg"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
        <Select
          value={sort}
          onValueChange={(value) => {
            setSort(value as SortKey);
            syncUrl({ sort: value });
          }}
        >
          <SelectTrigger aria-label="排序方式" className="min-w-[9rem]">
            <SelectValue placeholder={sortLabels.recommended}>
              {sortLabels[sort]}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {Object.entries(sortLabels).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          value={category}
          onValueChange={(value) => {
            if (!value) return;
            setCategory(value as SkillCategory);
            syncUrl({ category: value });
          }}
        >
          <ToggleGroupItem value="all">全部分类</ToggleGroupItem>
          {categoryOptions.map((o) => (
            <ToggleGroupItem key={o.value} value={o.value}>
              {o.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-label text-dim">门槛</span>
        <ToggleGroup
          type="single"
          variant="subtle"
          value={textOnly ? "text" : "all"}
          onValueChange={(value) => {
            if (!value) return;
            const next = value === "text";
            setTextOnly(next);
            syncUrl({ text: next ? "1" : "all" });
          }}
        >
          <ToggleGroupItem value="all">不限</ToggleGroupItem>
          <ToggleGroupItem value="text">纯文本，不带脚本</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2 text-label text-dim">
        <span>
          共 <span className="font-mono text-fg">{list.length}</span> 个 Skills
          {active > 0 && ` · ${active} 项筛选生效`}
          <span className="ml-2 text-dim">· {sortLabels[sort]}</span>
        </span>
        <div className="flex items-baseline gap-3">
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
          <span className="text-caption">收录不代表推荐 · 带「带脚本」的接之前先看安全提示</span>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-note text-muted">没有匹配的 Skills</p>
          <p className="mt-1 text-label text-dim">换个分类，或清空关键词</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <SkillCard key={s.slug} skill={s} />
          ))}
        </div>
      )}
    </div>
  );
}
