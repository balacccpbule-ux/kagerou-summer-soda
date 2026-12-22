#requires -Version 7.0
# Run the archived masks against saved image inputs in an isolated output tree.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$art = Join-Path $root 'art'
$out = Join-Path $root ('out/replay-' + [guid]::NewGuid().ToString('N').Substring(0,10))
if (-not $IsWindows) { throw 'These original composites use System.Drawing on Windows.' }
Get-Command ffmpeg.exe -ErrorAction Stop | Out-Null
New-Item -Path $out -ItemType Directory | Out-Null
foreach ($folder in '03-repair','05-neckline','06-banana3') {
    Copy-Item -LiteralPath (Join-Path $art $folder) -Destination $out -Recurse
}
foreach ($entry in @(
    @('05-neckline','合回原图.ps1','汽水放晴-局部修正v3.png'),
    @('06-banana3','合成.ps1','汽水放晴-局部精修.png')
)) {
    $work = Join-Path $out $entry[0]
    $dst = Join-Path $work $entry[2]
    Move-Item -LiteralPath $dst -Destination "$dst.expected"
    Move-Item -LiteralPath "$work/工作底稿/局部蒙版.png" -Destination "$work/工作底稿/局部蒙版.png.expected"
    & (Join-Path $work ('工作底稿/' + $entry[1]))
    if ($LASTEXITCODE -ne 0) { throw 'FFmpeg failed' }
    foreach ($name in $dst,"$work/工作底稿/局部蒙版.png") {
        $fresh = (Get-FileHash -LiteralPath $name).Hash
        if ($fresh -ne (Get-FileHash -LiteralPath "$name.expected").Hash) {
            $one = & ffmpeg.exe -v error -i $name -pix_fmt rgba -f hash -hash sha256 -
            $two = & ffmpeg.exe -v error -i "$name.expected" -pix_fmt rgba -f hash -hash sha256 -
            if (-not $one -or $one -ne $two) { throw "Different pixels in $name" }
            Write-Output "Same pixels, different PNG encoding. $name"
        } else { Write-Output "SHA-256 OK  $name" }
    }
}
Write-Output "Replay output  $out"
