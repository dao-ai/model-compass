"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** 复制文本：优先 Clipboard API，老浏览器退回临时 textarea + execCommand */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
}

/**
 * 全站统一的「复制」按钮：CommandBlock、安装面板、其他安装方式都用它。
 * 复制后 1.8s 内显示「已复制」，并用 aria-live 播报，读屏也能拿到反馈。
 */
export function CopyButton({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await copyText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={copy}
          className={className}
          aria-live="polite"
        >
          {copied ? (
            <>
              <Check data-icon="inline-start" className="text-open" />
              已复制
            </>
          ) : (
            <>
              <Copy data-icon="inline-start" />
              复制
            </>
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {copied ? "已复制到剪贴板" : "复制到剪贴板"}
      </TooltipContent>
    </Tooltip>
  );
}
