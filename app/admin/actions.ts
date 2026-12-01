"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteEntry, getEntry, saveEntry, type Kind } from "@/lib/store";
import { mergePayload, parseForm, SLUG_FIELD } from "@/lib/fields";
import { describeExport, exportDatabaseToJson } from "@/lib/sync";

const KINDS: Kind[] = ["model", "agent", "news", "resource"];

function assertKind(value: string): Kind {
  if (!KINDS.includes(value as Kind)) throw new Error(`未知类型：${value}`);
  return value as Kind;
}

function refreshAll() {
  // 内容改动会影响首页、列表、详情、对比等多处，统一刷新一轮
  for (const path of ["/", "/models", "/agents", "/news", "/resources", "/compare"]) {
    revalidatePath(path);
  }
  revalidatePath("/models/[slug]", "page");
  revalidatePath("/agents/[slug]", "page");
  for (const kind of KINDS) revalidatePath(`/admin/${kind}`);
}

export async function saveEntryAction(formData: FormData) {
  const kind = assertKind(String(formData.get("kind")));
  const parsed = parseForm(kind, formData);
  const slug = String(parsed[SLUG_FIELD[kind]] ?? "").trim();

  if (!slug) {
    redirect(`/admin/${kind}/new?error=slug`);
  }

  const originalSlug = String(formData.get("originalSlug") ?? "").trim();
  if (originalSlug && originalSlug !== slug) {
    const conflict = await getEntry(kind, slug);
    if (conflict) {
      redirect(`/admin/${kind}/${originalSlug}?error=${encodeURIComponent("标识已存在")}`);
    }
  }

  const existing = originalSlug ? await getEntry(kind, originalSlug) : null;
  const previous = existing ? (JSON.parse(existing.data) as Record<string, unknown>) : null;
  const payload = mergePayload(kind, parsed, previous);

  await saveEntry(kind, slug, payload, originalSlug || undefined);
  refreshAll();
  redirect(`/admin/${kind}?saved=${encodeURIComponent(slug)}`);
}

export async function exportJsonAction() {
  let query = "";
  try {
    const results = await exportDatabaseToJson();
    query = `synced=${encodeURIComponent(describeExport(results))}`;
  } catch (error) {
    query = `error=${encodeURIComponent((error as Error).message)}`;
  }
  redirect(`/admin?${query}`);
}

export async function deleteEntryAction(formData: FormData) {
  const kind = assertKind(String(formData.get("kind")));
  const slug = String(formData.get("slug") ?? "");
  if (!slug) redirect(`/admin/${kind}`);

  await deleteEntry(kind, slug);
  refreshAll();
  redirect(`/admin/${kind}?deleted=${encodeURIComponent(slug)}`);
}
