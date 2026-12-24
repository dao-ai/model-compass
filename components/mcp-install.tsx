"use client";

import { useState } from "react";
import type { McpServer } from "@/lib/types";
import { buildConfig, MCP_CLIENTS, type ClientId } from "@/lib/mcp";
import { CopyButton } from "@/components/copy-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** 安装配置面板：按客户端切 Tab，一键复制整段 JSON */
export function McpInstall({ server }: { server: McpServer }) {
  const [client, setClient] = useState<ClientId>("cursor");

  return (
    <div className="rounded-xl border border-line bg-panel">
      <Tabs
        value={client}
        onValueChange={(value) => setClient(value as ClientId)}
        className="gap-0"
      >
        <div className="border-b border-line p-2">
          <TabsList aria-label="MCP 客户端">
            {MCP_CLIENTS.map((c) => (
              <TabsTrigger key={c.id} value={c.id}>
                {c.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {MCP_CLIENTS.map((c) => {
          const code = buildConfig(server, c.id);
          return (
            <TabsContent key={c.id} value={c.id} className="px-4 pt-3">
              <div className="text-label leading-relaxed text-muted">
                配置文件：<span className="font-mono text-fg/85">{c.where}</span>
                <div className="mt-1 text-dim">{c.note}</div>
              </div>

              <div className="relative mt-3 pb-4">
                <div className="absolute right-2.5 top-2.5">
                  <CopyButton text={code} />
                </div>
                <pre className="no-scrollbar overflow-x-auto rounded-lg border border-line/70 bg-panel-2 p-4 pr-24 font-mono text-label leading-relaxed text-fg/90">
                  {code}
                </pre>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}