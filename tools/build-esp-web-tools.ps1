param([string]$NpmCli)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$commit = 'fab2ba48253d19fd29a15af57bec771d34978b62'
$sha256 = 'F34BAF7675E3980C2577A83F037EBC5B25EC99B2E8592F49C8F52E545C234ABE'
$output = Join-Path $PSScriptRoot '../dist/vendor/esp-web-tools/10.4.0-zh-tw'
$patch = (Resolve-Path -LiteralPath (Join-Path $output 'zh-tw.patch')).Path
$tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$temp = Join-Path $tempRoot ("arcade-esp-web-tools-" + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temp | Out-Null

try {
    Push-Location -LiteralPath $temp
    try {
        Invoke-WebRequest "https://codeload.github.com/esphome/esp-web-tools/tar.gz/$commit" -OutFile upstream.tgz
        if ((Get-FileHash -LiteralPath upstream.tgz -Algorithm SHA256).Hash -ne $sha256) {
            throw 'ESP Web Tools 原始碼的 SHA-256 不符。'
        }
        tar -xzf upstream.tgz --strip-components 1
        git apply --whitespace=error -- $patch
        if ($NpmCli) { node $NpmCli ci --no-audit --no-fund }
        else { npm ci --no-audit --no-fund }

        $nodeEnvBefore = $env:NODE_ENV
        try {
            $env:NODE_ENV = 'production'
            node node_modules/typescript/bin/tsc
            node node_modules/rollup/dist/bin/rollup -c
        } finally {
            $env:NODE_ENV = $nodeEnvBefore
        }

        $licenseFiles = [ordered]@{
            'material-web.txt' = '@material/web/LICENSE'
            'esptool-js.txt' = 'esptool-js/LICENSE'
            'improv-wifi-serial-sdk.txt' = 'improv-wifi-serial-sdk/LICENSE'
            'lit.txt' = 'lit/LICENSE'
            'lit-element.txt' = 'lit-element/LICENSE'
            'lit-html.txt' = 'lit-html/LICENSE'
            'lit-reactive-element.txt' = '@lit/reactive-element/LICENSE'
            'tslib-license.txt' = 'tslib/LICENSE.txt'
            'tslib-copyright.txt' = 'tslib/CopyrightNotice.txt'
            'pako.txt' = 'esptool-js/node_modules/pako/LICENSE'
            'atob-lite.txt' = 'atob-lite/LICENSE.md'
        }
        $licenseDir = Join-Path $output 'licenses'
        New-Item -ItemType Directory -Force -Path $licenseDir | Out-Null
        foreach ($name in $licenseFiles.Keys) {
            Copy-Item -LiteralPath (Join-Path 'node_modules' $licenseFiles[$name]) -Destination (Join-Path $licenseDir $name)
        }
        Copy-Item -LiteralPath 'LICENSE' -Destination (Join-Path $output 'LICENSE.txt')
        $chunks = Get-ChildItem -LiteralPath 'dist/web' -File -Filter '*.js'
        $familyChunk = $chunks | Where-Object Name -eq 'install-dialog-ByVUc0p4.js'
        if (!$familyChunk) { throw 'Update the Family Mail loader import for the rebuilt installer.' }
        Add-Content -LiteralPath $familyChunk.FullName -Value 'export { Es as FamilyESPLoader, qr as FamilyTransport };'
        & node --check $familyChunk.FullName
        if ($LASTEXITCODE -ne 0) { throw 'The rebuilt installer does not expose the Family Mail loader.' }
        $names = $chunks.Name
        Get-ChildItem -LiteralPath $output -File -Filter '*.js' |
            Where-Object Name -NotIn $names |
            ForEach-Object { Remove-Item -LiteralPath $_.FullName }
        foreach ($chunk in $chunks) {
            Copy-Item -LiteralPath $chunk.FullName -Destination $output
        }
    } finally {
        Pop-Location
    }
} finally {
    $resolved = (Resolve-Path -LiteralPath $temp).Path
    if ($resolved -eq $temp -and [IO.Path]::GetFileName($resolved) -match '^arcade-esp-web-tools-[0-9a-f]{32}$') {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
