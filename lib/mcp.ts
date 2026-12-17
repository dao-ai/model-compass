/**
 * MCP 安装配置生成。
 *
 * 规则很简单：有远程地址就优先远程（复制 URL 就能用），没有就按包类型生成本地启动命令
 * （npm → npx，pypi → uvx，oci → docker run）。所有客户端配置都由同一份 data/mcp-servers.json
 * 推导，页面不存手工片段，避免数据改了配置忘改。
 */
import type { McpServer } from "@/lib/types";

export type ClientId = "claude" | "cursor" | "cline" | "vscode";

export interface ClientMeta {
  id: ClientId;
  /** 标签页上显示的名字 */
  label: string;
  /** 配置文件位置 / 入口 */
  where: string;
  /** 给人看的简短说明 */
  note: string;
}

export const MCP_CLIENTS: ClientMeta[] = [
  {
    id: "claude",
    label: "Claude Desktop",
    where: "claude_desktop_config.json（Windows 在 %APPDATA%\\Claude\\ 下）",
    note: "保存后完全退出 Claude Desktop（托盘也要退），再重新打开。",
  },
  {
    id: "cursor",
    label: "Cursor",
    where: "项目里的 .cursor/mcp.json，或全局 ~/.cursor/mcp.json",
    note: "保存后在 Cursor 的 Settings → MCP 里确认服务已亮绿灯。",
  },
  {
    id: "cline",
    label: "Cline",
    where: "Cline 面板 → MCP Servers → Configure MCP Servers",
    note: "把整段 JSON 粘贴进去保存，Cline 会自动重连。",
  },
  {
    id: "vscode",
    label: "VS Code",
    where: "项目里的 .vscode/mcp.json",
    note: "保存后在 MCP Servers 面板里点击 Start。",
  },
];

/** 连接方式：有远程地址就远程，否则走本地包 */
export function installMode(server: McpServer): "remote" | "stdio" {
  return server.remote ? "remote" : "stdio";
}

/** 本地运行需要什么运行时，给页面上的「前置条件」用 */
export function stdioRuntime(server: McpServer): { runtime: string; hint: string } | null {
  if (installMode(server) === "remote") return null;
  const rt = server.package?.registryType;
  if (rt === "npm") {
    return { runtime: "Node.js", hint: "需要本机装了 Node.js（18+），命令里用的是 npx" };
  }
  if (rt === "pypi") {
    return { runtime: "Python + uv", hint: "需要本机装了 uv（Python 包管理器），命令里用的是 uvx" };
  }
  if (rt === "oci") {
    return { runtime: "Docker", hint: "需要本机装了 Docker Desktop 并已启动" };
  }
  return null;
}

function stdioCommand(server: McpServer): { command: string; args: string[] } | null {
  const pkg = server.package;
  if (!pkg) return null;
  const extra = server.args ?? [];
  if (pkg.registryType === "npm") {
    return { command: "npx", args: ["-y", pkg.identifier, ...extra] };
  }
  if (pkg.registryType === "pypi") {
    return { command: "uvx", args: [pkg.identifier, ...extra] };
  }
  const envArgs = Object.keys(server.env ?? {}).flatMap((k) => ["-e", k]);
  return { command: "docker", args: ["run", "-i", "--rm", ...envArgs, pkg.identifier] };
}

function compact<T extends Record<string, unknown>>(obj: T): T {
  // 去掉 undefined 字段，保证输出的 JSON 干净
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null),
  ) as T;
}

/** 生成某个客户端的完整配置文件内容（美化后的 JSON 字符串） */
export function buildConfig(server: McpServer, client: ClientId): string {
  const remote = installMode(server) === "remote";
  const headers = server.headers;
  const env = server.env;

  if (client === "claude") {
    let entry: Record<string, unknown>;
    if (remote) {
      const headerArgs = Object.entries(headers ?? {}).flatMap(([k, v]) => [
        "--header",
        `${k}: ${v}`,
      ]);
      entry = {
        command: "npx",
        args: ["-y", "mcp-remote", server.remote!.url, ...headerArgs],
      };
    } else {
      const cmd = stdioCommand(server)!;
      entry = compact({ command: cmd.command, args: cmd.args, env });
    }
    return JSON.stringify({ mcpServers: { [server.slug]: entry } }, null, 2);
  }

  if (client === "vscode") {
    let entry: Record<string, unknown>;
    if (remote) {
      entry = compact({ type: "http", url: server.remote!.url, headers });
    } else {
      const cmd = stdioCommand(server)!;
      entry = compact({ type: "stdio", command: cmd.command, args: cmd.args, env });
    }
    return JSON.stringify({ servers: { [server.slug]: entry } }, null, 2);
  }

  // cursor / cline
  let entry: Record<string, unknown>;
  if (remote) {
    entry = compact({
      type: client === "cline" ? "streamableHttp" : undefined,
      url: server.remote!.url,
      headers,
    });
  } else {
    const cmd = stdioCommand(server)!;
    entry = compact({ command: cmd.command, args: cmd.args, env });
  }
  return JSON.stringify({ mcpServers: { [server.slug]: entry } }, null, 2);
}

/** 把 curl 风格的远程地址给出来，方便在支持「远程 MCP」的客户端里直接粘贴 */
export function remoteUrl(server: McpServer): string | null {
  return server.remote?.url ?? null;
}