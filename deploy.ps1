# 一键发布：提交本地改动 → 推送到 GitHub → 等 Pages 部署结果
# 用法：
#   .\deploy.ps1 -Message "修首页样式" -Include "app/page.tsx,components/x.tsx"
#                                     # 只提交这些文件（推荐，多会话共享工作区时用）
#   .\deploy.ps1 -Message "..." -All   # 提交工作区全部改动（老的 git add -A 行为）
#   .\deploy.ps1 -NoCommit             # 只推送并等结果，不提交
#   .\deploy.ps1                       # 工作区干净时=只推送；有改动时会列出来并退出，不会盲提交
param(
    [string]$Message = "",
    [string[]]$Include = @(),
    [switch]$All,
    [switch]$NoCommit,
    [int]$TimeoutMinutes = 15
)

# 5.1 下 native 命令的 stderr 经 2>&1 会被包成 ErrorRecord，若 ErrorActionPreference=Stop
# 会把 git fetch/push 的普通进度信息当成终止错误，脚本直接中断；5.1 降到 Continue，
# 错误判断仍靠 $LASTEXITCODE 与输出文本匹配，不影响 7.x 行为。
$ErrorActionPreference = if ($PSVersionTable.PSVersion.Major -lt 7) { "Continue" } else { "Stop" }
Set-Location -Path $PSScriptRoot

# 兜底：某些环境下 shell 的 PATH 里没有 git（本机装在 Program Files\Git）
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    foreach ($p in @("C:\Program Files\Git\cmd", "C:\Program Files (x86)\Git\cmd")) {
        if (Test-Path (Join-Path $p "git.exe")) { $env:PATH = "$p;$env:PATH"; break }
    }
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Write-Host "找不到 git，请先安装 Git for Windows" -ForegroundColor Red; exit 1 }

function Info($t) { Write-Host $t -ForegroundColor Cyan }
function Ok($t)   { Write-Host $t -ForegroundColor Green }
function Warn($t) { Write-Host $t -ForegroundColor Yellow }
function Bad($t)  { Write-Host $t -ForegroundColor Red }

# ---------- 1. 前置检查 ----------
$remote = (git remote get-url origin 2>$null)
if (-not $remote) { Bad "当前目录没有配置 origin，先 git init / git remote add"; exit 1 }
if ($remote -match 'github\.com[:/](?<owner>[^/]+)/(?<repo>[^/]+?)(\.git)?$') {
    $owner = $Matches.owner
    $repo  = $Matches.repo
} else { Bad "无法从 origin 解析 owner/repo：$remote"; exit 1 }

$branch = (git rev-parse --abbrev-ref HEAD).Trim()
$siteUrl = "https://$($owner.ToLower()).github.io/$repo/"
$actionsUrl = "https://github.com/$owner/$repo/actions"

Info "仓库  : $owner/$repo"
Info "分支  : $branch"
Info "站点  : $siteUrl"
Write-Host ""

# ---------- 2. 提交本地改动 ----------
# 不再默认 git add -A：工作区可能同时有别的会话/别人没验证完的改动，
# 盲提交会把半成品打包上线，所以默认只提交 -Include 里点名的文件。
if (-not $NoCommit) {
    $dirty = git status --porcelain
    if (-not $dirty) {
        Info "工作区无改动，跳过提交"
    } else {
        $dirtyFiles = @($dirty | ForEach-Object { $_.Substring(3).Trim() })

        if ($All) {
            $toAdd = $dirtyFiles
        } elseif ($Include.Count -gt 0) {
            $toAdd = @()
            foreach ($f in $Include) {
                $norm = $f.Trim().Trim('"').Replace('\', '/')
                if (Test-Path -LiteralPath $norm) {
                    $toAdd += $norm
                } else {
                    Bad "待提交文件不存在：$norm"
                    exit 1
                }
            }
        } else {
            $toAdd = @()
        }

        if ($toAdd.Count -eq 0) {
            Warn "工作区有 $($dirtyFiles.Count) 处改动，但没有点名要提交哪些，已停下（不会盲提交）："
            $dirtyFiles | ForEach-Object { Write-Host "  - $_" }
            Write-Host ""
            Warn "确认哪些属于本次改动后重跑，例如："
            Write-Host "  .\deploy.ps1 -Message `"说明`" -Include `"$(($dirtyFiles | Select-Object -First 2) -join ',')`""
            Warn "确实要全部提交时加 -All；只想推送已有提交加 -NoCommit"
            exit 2
        }

        $still = @($dirtyFiles | Where-Object { $toAdd -notcontains $_ })
        if ($still.Count -gt 0) {
            Warn "以下改动不在本次提交范围内，会留在工作区："
            $still | ForEach-Object { Write-Host "  - $_" }
        }

        if ([string]::IsNullOrWhiteSpace($Message)) {
            $Message = "update: " + ($toAdd -join "、")
            if ($Message.Length -gt 72) { $Message = $Message.Substring(0, 72) }
        }

        Info "正在提交（$($toAdd.Count) 个文件）：$Message"
        foreach ($f in $toAdd) { git --literal-pathspecs add -- $f | Out-Null }
        git commit -m $Message | Out-Null
        if ($LASTEXITCODE -ne 0) { Bad "提交失败（可能这些文件没有实际改动）"; exit 1 }
        Ok "已提交"
    }
} else {
    Info "-NoCommit：跳过提交"
}
Write-Host ""

# ---------- 3. 同步远端（采集 bot 会定期推送数据提交，先 rebase 再推，避免 fetch first）----------
Info "同步远端 origin/$branch ..."
git fetch origin $branch 2>&1 | Out-Null
$behind = [int](git rev-list "$branch..origin/$branch" --count 2>$null)
if ($behind -gt 0) {
    Info "落后远端 $behind 个提交，正在 rebase ..."
    $rebaseOut = git -c core.editor=true pull --rebase origin $branch 2>&1
    if ($LASTEXITCODE -ne 0) {
        Bad "rebase 失败，可能有冲突："
        $rebaseOut | ForEach-Object { Write-Host "  $_" }
        Warn "解决冲突后重跑，或用 git rebase --abort 放弃"
        exit 1
    }
    Ok "已变基到远端最新"
} else {
    Info "已是最新"
}
Write-Host ""

# ---------- 4. 推送 ----------
Info "推送到 origin/$branch ..."
$env:GIT_TERMINAL_PROMPT = "0"

# git push 在被锁或半成功时也会返回 0（例如 "Everything up-to-date"），
# 所以除了退出码，还要看输出里有没有 error / rejected 之类的字样
function PushFailed($out) {
    if ($LASTEXITCODE -ne 0) { return $true }
    $text = ($out | Out-String)
    return ($text -match '(?m)^\s*(error|fatal):' -or $text -match '! \[rejected\]' -or $text -match 'Permission denied')
}

$pushOut = git push origin $branch 2>&1
$pushOut | ForEach-Object { Write-Host "  $_" }

# 推送前的 HEAD，用来判断这次是否真的把新提交送出去了
$headBefore = (git rev-parse HEAD).Trim()
if ((PushFailed $pushOut)) {
    if (($pushOut | Out-String) -match 'Permission denied|Unable to create') {
        Bad "推送失败：写 .git 被系统拒绝（文件权限问题），本次没有推上去"
        Warn "请检查 E:\ 目录的写入权限，或换用有权限的账户执行"
        exit 1
    }
    # 推送瞬间又有人（bot）推了新提交：再补一次 rebase 后重试
    Warn "推送被拒，重新同步后再试一次 ..."
    git fetch origin $branch 2>&1 | Out-Null
    git -c core.editor=true pull --rebase origin $branch 2>&1 | ForEach-Object { Write-Host "  $_" }
    $pushOut = git push origin $branch 2>&1
    $pushOut | ForEach-Object { Write-Host "  $_" }
    if ((PushFailed $pushOut)) { Bad "推送失败，请检查 GitHub 凭据或冲突"; exit 1 }
}
Ok "推送完成"

$head = (git rev-parse HEAD).Trim()
$short = $head.Substring(0, 7)
Write-Host ""

# ---------- 5. 等 Actions 结果 ----------
Info "等待 GitHub Actions（commit $short）..."
$deadline = (Get-Date).AddMinutes($TimeoutMinutes)
$runId = $null
$api = "https://api.github.com/repos/$owner/$repo/actions/runs?per_page=20"

while ((Get-Date) -lt $deadline) {
    try {
        $resp = Invoke-RestMethod -Uri $api -Headers @{ "User-Agent" = "deploy-script" } -TimeoutSec 30
        $run = $resp.workflow_runs | Where-Object { $_.head_sha -eq $head } | Select-Object -First 1
        if ($run) {
            $runId = $run.id
            if ($run.status -eq "completed") {
                $link = $run.html_url
                Write-Host ""
                if ($run.conclusion -eq "success") {
                    Ok "部署成功（conclusion: success）"
                    Info "本次记录：$link"
                    Start-Sleep -Seconds 5
                    try {
                        $check = Invoke-WebRequest -Uri $siteUrl -UseBasicParsing -TimeoutSec 60 -MaximumRedirection 5
                        Ok "线上自检：$siteUrl → HTTP $($check.StatusCode)，$($check.RawContentLength) 字节"
                    } catch {
                        Warn "线上自检未通过：$($_.Exception.Message)"
                        Warn "Pages 有时需要几秒生效，稍后手动刷新 $siteUrl"
                    }
                } else {
                    Bad "部署失败（conclusion: $($run.conclusion)）"
                    Info "看日志：$link"
                    exit 1
                }
                exit 0
            }
            Write-Host ("  [{0}] {1}" -f (Get-Date -Format "HH:mm:ss"), $run.status)
        } else {
            Write-Host ("  [{0}] 还没排到这个 commit 的 run，继续等..." -f (Get-Date -Format "HH:mm:ss"))
        }
    } catch {
        Warn "查询 Actions 接口失败：$($_.Exception.Message)"
    }
    Start-Sleep -Seconds 20
}

Write-Host ""
Warn "等超时了（$TimeoutMinutes 分钟），去这里看：$actionsUrl"
if ($runId) { Warn "run 地址：https://github.com/$owner/$repo/actions/runs/$runId" }
exit 2
