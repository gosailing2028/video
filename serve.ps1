# Simple static file server using HttpListener
# Usage: powershell -ExecutionPolicy Bypass -File ./serve.ps1 [port]

$port = 5173
if ($args.Length -ge 1) {
  try { $port = [int]$args[0] } catch {}
}
$bindHost = "127.0.0.1"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$listener = $null
$maxTries = 10
for ($i = 0; $i -lt $maxTries; $i++) {
  $prefix = "http://{0}:{1}/" -f $bindHost, $port
  try {
    $listener = New-Object System.Net.HttpListener
    $listener.Prefixes.Clear()
    $listener.Prefixes.Add($prefix)
    $listener.Start()
    Write-Host ("Preview: {0}" -f $prefix)
    break
  } catch {
    $port++
    Start-Sleep -Milliseconds 150
  }
}

if (-not $listener) { throw "Failed to start HttpListener" }

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".htm"  = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".json" = "application/json; charset=utf-8"
  ".ico"  = "image/x-icon"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
}

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $path = $ctx.Request.Url.AbsolutePath.TrimStart('/')
    if ([string]::IsNullOrWhiteSpace($path)) { $path = "index.html" }
    $file = Join-Path $root $path

    if (-not (Test-Path -LiteralPath $file)) {
      $ctx.Response.StatusCode = 404
      $bytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $ctx.Response.OutputStream.Write($bytes,0,$bytes.Length)
      $ctx.Response.Close()
      continue
    }

    $ext = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
    $ctype = $mime[$ext]
    if (-not $ctype) { $ctype = "application/octet-stream" }

    $bytes = [System.IO.File]::ReadAllBytes($file)
    $ctx.Response.ContentType = $ctype
    $ctx.Response.ContentLength64 = $bytes.Length
    $ctx.Response.OutputStream.Write($bytes,0,$bytes.Length)
    $ctx.Response.Close()
  } catch {
    # ignore errors per request
  }
}