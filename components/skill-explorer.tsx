"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { Skill, SkillCategory } from "@/lib/types";
import { skillCategoryLabels, skillCategoryOptions } from "@/data/skills";
import { SkillCard } from "@/components/skill-card";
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

type SortKey = "recommended" | "stars" | "updated" | "name";

const sortLabels: Record<SortKey, string> = {
  recommended: "新手推荐优先",
  stars: "Stars 从高到低",
  updated: "最近更新",
  name: "按名称 A–Z",
};

function syncUrl(next: { q?: string; category?: string; text?: string; sort?: string; page?: string }) {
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
  if ("page" in next) apply("page", next.page, ["", "1"]);
  const qs = url.searchParams.toString();
  window.history.replaceState(null, "", `${url.pathname}${qs ? `?${qs}` : ""}${url.hash}`);
}

export function SkillExplorer({ skills }: { skills: Skill[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [textOnly, setTextOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("recommended");
  const [page, setPage] = useState(1);
  const listTopRef = useRef<HTMLDivElement>(null);

  // 不用 useSearchParams：它会导致静态导出整页退出预渲染
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlQ = sp.get("q");
    const urlCat = sp.get("category");
    const urlText = sp.get("text");
    const urlSort = sp.get("sort");
    const urlPage = Number.parseInt(sp.get("page") ?? "", 10);
    if (urlQ) setQ(urlQ);
    if (urlCat && skillCategoryOptions.some((o) => o.value === urlCat)) {
      setCategory(urlCat);
    }
    if (urlText === "1") setTextOnly(true);
    if (urlSort && urlSort in sortLabels) setSort(urlSort as SortKey);
    if (Number.isFinite(urlPage) && urlPage > 1) setPage(urlPage);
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

  // 分页：客户端切片，page=1 不写进 URL（当前只有 20 条时不出现分页条）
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

  const active = (q.trim() ? 1 : 0) + (category !== "all" ? 1 : 0) + (textOnly ? 1 : 0);

  const resetAll = () => {
    setQ("");
    setCategory("all");
    setTextOnly(false);
    setSort("recommended");
    resetPage();
    syncUrl({
      q: "",
      category: "all",
      text: "all",
      sort: "recommended",
      page: "1",
    });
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
              resetPage();
              syncUrl({ q: e.target.value, page: "1" });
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
        <Select
          value={sort}
          onValueChange={(value) => {
            setSort(value as SortKey);
            resetPage();
            syncUrl({ sort: value, page: "1" });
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
            resetPage();
            syncUrl({ category: value, page: "1" });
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
            resetPage();
            syncUrl({ text: next ? "1" : "all", page: "1" });
          }}
        >
          <ToggleGroupItem value="all">不限</ToggleGroupItem>
          <ToggleGroupItem value="text">纯文本，不带脚本</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div
        ref={listTopRef}
        tabIndex={-1}
        className="mt-6 flex flex-wrap items-baseline justify-between gap-2 text-label text-dim outline-none"
      >
        <span aria-live="polite">
          共 <span className="font-mono text-fg">{list.length}</span> 个 Skills
          {pageCount > 1 && ` · 第 ${currentPage}/${pageCount} 页`}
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
          {pageItems.map((s) => (
            <SkillCard key={s.slug} skill={s} />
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
