# Build script: merges /src into a single standalone HTML file at /product/timemark-camera.html
$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$SrcDir = Join-Path $RootDir "src"
$ProductDir = Join-Path $RootDir "product"
$SrcHtmlPath = Join-Path $SrcDir "index.html"
$OutHtmlPath = Join-Path $ProductDir "timemark-camera.html"

if (-not (Test-Path $SrcHtmlPath)) {
    throw "Source HTML not found: $SrcHtmlPath"
}

if (-not (Test-Path $ProductDir)) {
    New-Item -ItemType Directory -Path $ProductDir | Out-Null
}

$html = Get-Content -Path $SrcHtmlPath -Raw -Encoding UTF8

# Inline all local CSS <link rel="stylesheet" href="...">
$cssPattern = '<link\s+rel="stylesheet"\s+href="([^"]+)"\s*/?>'
$html = [regex]::Replace($html, $cssPattern, {
    param($match)
    $relPath = $match.Groups[1].Value -replace '/', '\'
    $fullPath = Join-Path $SrcDir $relPath
    if (-not (Test-Path $fullPath)) {
        throw "Referenced CSS file not found: $fullPath"
    }
    $cssContent = Get-Content -Path $fullPath -Raw -Encoding UTF8
    return "<style>`n$cssContent`n  </style>"
})

# Inline all local JS <script src="..."></script>
$jsPattern = '<script\s+src="([^"]+)"\s*></script>'
$html = [regex]::Replace($html, $jsPattern, {
    param($match)
    $relPath = $match.Groups[1].Value -replace '/', '\'
    $fullPath = Join-Path $SrcDir $relPath
    if (-not (Test-Path $fullPath)) {
        throw "Referenced JS file not found: $fullPath"
    }
    $jsContent = Get-Content -Path $fullPath -Raw -Encoding UTF8
    return "<script>`n$jsContent`n  </script>"
})

# Verify no external local CSS/JS links remain
if ($html -match '<link\s+rel="stylesheet"' -or $html -match '<script\s+src="') {
    throw "Build verification failed: external stylesheet or script references still exist in output."
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($OutHtmlPath, $html, $utf8NoBom)

$sizeKb = [Math]::Round((Get-Item $OutHtmlPath).Length / 1KB, 2)
Write-Host "Build succeeded: $OutHtmlPath ($sizeKb KB)"
