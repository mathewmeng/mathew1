param(
    [int]$Port = 4173,
    [string]$StartPath = "/sprout-workshop/",
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$distRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\dist")).Path

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "text/javascript; charset=utf-8"
    ".mjs"  = "text/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".svg"  = "image/svg+xml"
    ".ico"  = "image/x-icon"
    ".bin"  = "application/octet-stream"
    ".stl"  = "model/stl"
    ".zip"  = "application/zip"
    ".md"   = "text/markdown; charset=utf-8"
    ".txt"  = "text/plain; charset=utf-8"
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
try {
    $listener.Start()
} catch {
    Write-Host "埠號 $Port 似乎已被占用（可能已開啟另一個預覽視窗）。" -ForegroundColor Yellow
    if (-not $NoBrowser) {
        Start-Process "http://localhost:$Port$StartPath"
    }
    exit 0
}

$url = "http://localhost:$Port$StartPath"
Write-Host ""
Write-Host "==============================================" -ForegroundColor Green
Write-Host "  苔芽換裝基地 · 本機預覽伺服器已啟動！" -ForegroundColor Green
Write-Host "  換裝基地：$url" -ForegroundColor Cyan
Write-Host "  遊戲商店：http://localhost:$Port/" -ForegroundColor Cyan
Write-Host "  關閉這個視窗即可停止預覽。" -ForegroundColor Gray
Write-Host "==============================================" -ForegroundColor Green
Write-Host ""

if (-not $NoBrowser) {
    Start-Process $url
}

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $stream = $client.GetStream()
            $stream.ReadTimeout = 3000
            $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
            $requestLine = $reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }
            while ($true) {
                $headerLine = $reader.ReadLine()
                if ([string]::IsNullOrEmpty($headerLine)) { break }
            }

            $parts = $requestLine.Split(" ")
            $rawTarget = if ($parts.Length -ge 2) { $parts[1] } else { "/" }
            $pathOnly = ($rawTarget -split "\?")[0]
            $decodedPath = [Uri]::UnescapeDataString($pathOnly)
            if ($decodedPath -eq "/" -or $decodedPath -eq "") {
                $decodedPath = "/index.html"
            } elseif ($decodedPath.EndsWith("/")) {
                $decodedPath = $decodedPath + "index.html"
            }

            $relative = $decodedPath.TrimStart("/").Replace("/", "\")
            $fullPath = [System.IO.Path]::GetFullPath((Join-Path $distRoot $relative))

            if (-not $fullPath.StartsWith($distRoot, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $fullPath -PathType Leaf)) {
                $body = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
                $hdr = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
                $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
                $stream.Write($hdrBytes, 0, $hdrBytes.Length)
                $stream.Write($body, 0, $body.Length)
            } else {
                $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
                $ct = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
                $body = [System.IO.File]::ReadAllBytes($fullPath)
                $hdr = "HTTP/1.1 200 OK`r`nContent-Type: $ct`r`nCache-Control: no-store`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
                $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
                $stream.Write($hdrBytes, 0, $hdrBytes.Length)
                $stream.Write($body, 0, $body.Length)
            }
            $stream.Flush()
        } catch {
            # Ignore client disconnects
        } finally {
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}
