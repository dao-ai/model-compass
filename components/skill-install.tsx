"use client";

import { useState } from "react";
import type { Skill } from "@/lib/types";
import { buildSkillCommand, SKILL_CLIENTS, type SkillClientId } from "@/lib/skills";
import { CopyButton } from "@/components/copy-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
            <div className="mt-2 flex flex-col gap-3">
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

  return (
    <div className="rounded-xl border border-line bg-panel">
      <Tabs
        value={client}
        onValueChange={(value) => setClient(value as SkillClientId)}
        className="gap-0"
      >
        <div className="border-b border-line p-2">
          <TabsList aria-label="安装客户端">
            {SKILL_CLIENTS.map((c) => (
              <TabsTrigger key={c.id} value={c.id}>
                {c.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {SKILL_CLIENTS.map((c) => (
          <TabsContent key={c.id} value={c.id} className="px-4 pb-1 pt-3">
            <div className="text-label leading-relaxed text-muted">
              技能目录：<span className="font-mono text-fg/85">{c.dir}</span>
              <div className="mt-1 text-dim">{c.note}</div>
            </div>
            <CommandBlock command={buildSkillCommand(skill, c.id)} />
            <div className="h-3" />
          </TabsContent>
        ))}
      </Tabs>

      {skill.install.alt && skill.install.alt.length > 0 && (
        <div className="border-t border-line px-4 py-4">
          <div className="text-label text-dim">其他安装方式</div>
          <div className="mt-2 flex flex-col gap-3">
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