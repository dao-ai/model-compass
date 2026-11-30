"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteEntry, saveEntry, type Kind } from "@/lib/store";
import { parseForm, SLUG_FIELD } from "@/lib/fields";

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
  const payload = parseForm(kind, formData);
  const slug = String(payload[SLUG_FIELD[kind]] ?? "").trim();

  if (!slug) {
    redirect(`/admin/${kind}/new?error=slug`);
  }

  await saveEntry(kind, slug, payload);
  refreshAll();
  redirect(`/admin/${kind}?saved=${encodeURIComponent(slug)}`);
}

export async function deleteEntryAction(formData: FormData) {
  const kind = assertKind(String(formData.get("kind")));
  const slug = String(formData.get("slug") ?? "");
  if (!slug) redirect(`/admin/${kind}`);

  await deleteEntry(kind, slug);
  refreshAll();
  redirect(`/admin/${kind}?deleted=${encodeURIComponent(slug)}`);
}
