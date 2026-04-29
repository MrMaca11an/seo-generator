# Создаёт публичный репозиторий на GitHub (если ещё нет) и пушит ветку main без сохранения PAT в git remote.
# Перед запуском: отзовите старый PAT (если попал в чат), создайте новый и ЗАДАЙТЕ только в этой сессии PowerShell:
#   $env:GH_TOKEN = '<новый PAT repo>'
#   cd ...\seo-generator
#   .\scripts\publish-github.ps1

param(
    [Parameter(Mandatory = $false)]
    [string]$Owner = 'MrMaca11an',

    [Parameter(Mandatory = $false)]
    [string]$RepoName = 'seo-description-generator'
)

$ErrorActionPreference = 'Stop'

if (-not $env:GH_TOKEN) {
    Write-Error 'Установите $env:GH_TOKEN (PAT со scope repo). Не кладите токен в mcp.json и не отправляйте его в чаты.'
}

$headers = @{
    Authorization = "Bearer $($env:GH_TOKEN)"
    Accept        = 'application/vnd.github+json'
    'User-Agent'  = 'seo-generator-publish-script'
}

$exists = $false
try {
    Invoke-RestMethod -Uri "https://api.github.com/repos/$Owner/$RepoName" -Headers $headers -Method Get | Out-Null
    $exists = $true
}
catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        $exists = $false
    }
    else {
        throw
    }
}

if (-not $exists) {
    $body = @{
        name        = $RepoName
        private     = $false
        description = 'NestJS SEO generator + Flowise Prediction API + SSE'
    } | ConvertTo-Json

    Invoke-RestMethod -Uri 'https://api.github.com/user/repos' -Headers $headers -Method Post -Body $body -ContentType 'application/json; charset=utf-8'
    Write-Host "Создан репозиторий: https://github.com/$Owner/$RepoName"
}
else {
    Write-Host "Репозиторий уже есть: https://github.com/$Owner/$RepoName"
}

$anonRemote = "https://github.com/$Owner/$RepoName.git"
$pushUrl = "https://$($env:GH_TOKEN)@github.com/$Owner/$RepoName.git"

git remote remove origin 2>$null
git remote add origin $anonRemote

# Одноразовый push по URL с PAT (GitHub поддерживает https://TOKEN@host/owner/repo.git)
git push $pushUrl refs/heads/main:refs/heads/main

git branch --set-upstream-to=origin/main main

Write-Host 'Push завершён. Remote без токена:' $anonRemote
