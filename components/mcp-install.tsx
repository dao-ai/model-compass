"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { McpServer } from "@/lib/types";
import { buildConfig, MCP_CLIENTS, type ClientId } from "@/lib/mcp";

/** 安装配置面板：按客户端切 Tab，一键复制整段 JSON */
export function McpInstall({ server }: { server: McpServer }) {
  const [client, setClient] = useState<ClientId>("cursor");
  const [copied, setCopied] = useState(false);

  const meta = MCP_CLIENTS.find((c) => c.id === client)!;
  const code = buildConfig(server, client);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // 老浏览器或不支持剪贴板时退回选中文本
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="flex flex-wrap gap-1 border-b border-line p-2">
        {MCP_CLIENTS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setClient(c.id);
              setCopied(false);
            }}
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
        配置文件：<span className="font-mono text-fg/85">{meta.where}</span>
        <div className="mt-1 text-dim">{meta.note}</div>
      </div>

      <div className="relative m-4 mt-3">
        <button
          type="button"
          onClick={copy}
          className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-1 text-label text-muted transition hover:border-brand/40 hover:text-fg"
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
        <pre className="no-scrollbar overflow-x-auto rounded-lg border border-line/70 bg-panel-2 p-4 pr-24 font-mono text-label leading-relaxed text-fg/90">
          {code}
        </pre>
      </div>
    </div>
  );
}