# 一键发布：提交本地改动 → 推送到 GitHub → 等 Pages 部署结果
# 用法：
#   .\deploy.ps1                      # 自动生成提交信息（按改动文件列）
#   .\deploy.ps1 -Message "修首页样式"  # 指定提交信息
#   .\deploy.ps1 -NoCommit            # 只推送并等结果，不提交
param(
    [string]$Message = "",
    [switch]$NoCommit,
    [int]$TimeoutMinutes = 15
)

$ErrorActionPreference = "Stop"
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
if (-not $NoCommit) {
    $changes = git status --porcelain
    if ($changes) {
        $files = (git status --porcelain | ForEach-Object { $_.Substring(3).Trim() }) -join "、"
        if ([string]::IsNullOrWhiteSpace($Message)) {
            $Message = "update: " + ($files.Substring(0, [Math]::Min(60, $files.Length)))
        }
        Info "发现改动，正在提交：$Message"
        git add -A | Out-Null
        git commit -m $Message | Out-Null
        Ok "已提交"
    } else {
        Info "工作区无改动，跳过提交"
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
