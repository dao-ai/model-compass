"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { Skill } from "@/lib/types";
import { buildSkillCommand, SKILL_CLIENTS, type SkillClientId } from "@/lib/skills";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // 老浏览器或不支持剪贴板时退回选中文本
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await copyText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1 text-label text-muted transition hover:border-brand/40 hover:text-fg"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-open" /> 已复制
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" /> 复制
        </>
      )}
    </button>
  );
}

function CommandBlock({ command }: { command: string }) {
  return (
    <div className="relative mt-3">
      <div className="absolute right-2.5 top-2.5">
        <CopyButton text={command} />
      </div>
      <pre className="no-scrollbar overflow-x-auto rounded-lg border border-line/70 bg-panel-2 p-4 pr-24 font-mono text-label leading-relaxed text-fg/90">
        {command}
      </pre>
    </div>
  );
}

/** 安装面板：skills CLI 的技能按客户端切 Tab；专用安装方式的技能直接展示命令 */
export function SkillInstall({ skill }: { skill: Skill }) {
  const [client, setClient] = useState<SkillClientId>("claude-code");

  if (skill.install.via === "custom") {
    const command = skill.install.command ?? "";
    return (
      <div className="rounded-xl border border-line bg-panel">
        <div className="px-4 pt-4 text-label text-muted">
          按仓库说明安装（不同客户端命令不同，下面的「其他安装方式」里挑了常用的）
        </div>
        <div className="px-4 pb-4">
          <CommandBlock command={command} />
        </div>
        {skill.install.alt && skill.install.alt.length > 0 && (
          <div className="border-t border-line px-4 py-4">
            <div className="text-label text-dim">其他安装方式</div>
            <div className="mt-2 space-y-3">
              {skill.install.alt.map((alt) => (
                <div key={alt.label}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-label text-muted">{alt.label}</span>
                    <CopyButton text={alt.command} />
                  </div>
                  <pre className="no-scrollbar mt-1.5 overflow-x-auto rounded-lg border border-line/70 bg-panel-2 p-3 font-mono text-label leading-relaxed text-fg/85">
                    {alt.command}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const meta = SKILL_CLIENTS.find((c) => c.id === client)!;
  const code = buildSkillCommand(skill, client);

  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="flex flex-wrap gap-1 border-b border-line p-2">
        {SKILL_CLIENTS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setClient(c.id)}
            aria-pressed={client === c.id}
            className={
              client === c.id
                ? "rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-label text-brand"
                : "rounded-lg border border-transparent px-3 py-1.5 text-label text-muted transition hover:bg-panel-2 hover:text-fg"
            }
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="px-4 pt-3 text-label leading-relaxed text-muted">
        技能目录：<span className="font-mono text-fg/85">{meta.dir}</span>
        <div className="mt-1 text-dim">{meta.note}</div>
      </div>

      <div className="mx-4 mb-1 mt-1">
        <CommandBlock command={code} />
      </div>

      {skill.install.alt && skill.install.alt.length > 0 && (
        <div className="border-t border-line px-4 py-4">
          <div className="text-label text-dim">其他安装方式</div>
          <div className="mt-2 space-y-3">
            {skill.install.alt.map((alt) => (
              <div key={alt.label}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label text-muted">{alt.label}</span>
                  <CopyButton text={alt.command} />
                </div>
                <pre className="no-scrollbar mt-1.5 overflow-x-auto rounded-lg border border-line/70 bg-panel-2 p-3 font-mono text-label leading-relaxed text-fg/85">
                  {alt.command}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}