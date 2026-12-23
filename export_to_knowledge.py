import json
import os
from collections import defaultdict

SRC = "data/agents.json"
DST = "E:/ai/knowledge/30_Resources/AI-Agent"

CATEGORY_NAMES = {
    "chat": "通用对话",
    "coding": "编程开发",
    "automation": "自动化与 Agent",
    "office": "办公效率",
    "research": "研究与搜索",
    "image": "图像生成",
    "video": "视频生成",
    "writing": "写作",
    "audio": "语音音频",
}

PRICING_NAMES = {
    "free": "免费",
    "freemium": "免费增值",
    "paid": "付费",
    "api": "按量计费",
}

os.makedirs(DST, exist_ok=True)

with open(SRC, encoding="utf-8") as f:
    agents = json.load(f)

by_cat = defaultdict(list)
for a in agents:
    by_cat[a.get("category", "other")].append(a)

# 分类页
for cat, items in sorted(by_cat.items(), key=lambda x: -len(x[1])):
    name = CATEGORY_NAMES.get(cat, cat)
    lines = [
        "---",
        f"title: AI Agent 清单 - {name}",
        "date: 2026-12-03",
        "tags: [AI-Agent, 工具清单, " + name + "]",
        "status: 持续更新",
        "source: model-compass 项目 data/agents.json",
        "---",
        "",
        f"# {name}",
        "",
        f"共 {len(items)} 个产品。",
        "",
        "相关：[AI Agent 总索引](./AI-Agent-总索引.md)",
        "",
    ]
    for a in sorted(items, key=lambda x: x["name"]):
        pricing = PRICING_NAMES.get(a.get("pricing", ""), a.get("pricing", ""))
        lines.append(f"## [{a['name']}]({a['url']})")
        lines.append("")
        lines.append(f"- **厂商**：{a.get('vendor', '-')}")
        lines.append(f"- **定价**：{pricing}")
        lines.append(f"- **发布**：{a.get('releaseDate', '-')}")
        lines.append(f"- **简介**：{a.get('summary', '-')}")
        features = a.get("features", [])
        if features:
            lines.append(f"- **特性**：{'、'.join(features)}")
        platforms = a.get("platforms", [])
        if platforms:
            lines.append(f"- **平台**：{'、'.join(platforms)}")
        tags = a.get("tags", [])
        if tags:
            lines.append(f"- **标签**：{'、'.join(tags)}")
        lines.append("")
    fname = name.replace(" ", "")
    with open(os.path.join(DST, f"{fname}.md"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines))

# 总索引
lines = [
    "---",
    "title: AI Agent 总索引 - 71 个产品清单",
    "date: 2026-12-03",
    "tags: [AI-Agent, 索引]",
    "status: 持续更新",
    "source: model-compass 项目 data/agents.json（71 条）",
    "---",
    "",
    "# AI Agent 总索引",
    "",
    "来自 model-compass 项目的结构化数据，共 71 个产品，按 9 类组织。",
    "",
    "## 分类导航",
    "",
    "| 分类 | 数量 | 笔记 |",
    "| --- | --- | --- |",
]
for cat, items in sorted(by_cat.items(), key=lambda x: -len(x[1])):
    name = CATEGORY_NAMES.get(cat, cat)
    lines.append(f"| {name} | {len(items)} | [{name}](./{name.replace(' ', '')}.md) |")
lines.extend([
    "",
    "## 定价分布",
    "",
    "| 定价 | 数量 |",
    "| --- | --- |",
])
from collections import Counter
for k, v in Counter(a.get("pricing", "?") for a in agents).most_common():
    lines.append(f"| {PRICING_NAMES.get(k, k)} | {v} |")
lines.extend([
    "",
    "## 使用说明",
    "",
    "原始数据：`E:/ai/model/model-compass/data/agents.json`",
    "",
    "这份清单是只读快照。项目数据更新后重新运行 `export_to_knowledge.py` 可重新生成。",
    "",
    "相关：[知识库搭建方法论](../知识管理/知识库搭建方法论.md)",
    "",
])
with open(os.path.join(DST, "AI-Agent-总索引.md"), "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(lines))

print(f"生成完成：1 篇索引 + {len(by_cat)} 篇分类页，共 {len(agents)} 个产品")
