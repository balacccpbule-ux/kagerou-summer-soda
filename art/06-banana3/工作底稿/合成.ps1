$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$work=$PSScriptRoot
$dir=Split-Path -Path $work -Parent
$src=Join-Path $dir 'banana3.png'
$base=[Drawing.Bitmap]::new($src)
$art=[Drawing.Bitmap]::new((Join-Path $work '定位.png'))
$matte=[Drawing.Bitmap]::new(640,512)
$dest=Join-Path $dir '汽水放晴-局部精修.png'
# Apertures in the crop. Only these windows accept painted pixels from the new illustration.
function Register-PaintPatch([int[]]$coords, [double]$pad, [string]$area, [double]$strength) {
  [int[]]$xs=for($i=0;$i -lt $coords.Length;$i+=2){$coords[$i]}
  [int[]]$ys=for($i=1;$i -lt $coords.Length;$i+=2){$coords[$i]}
  $lm=($xs|Measure-Object -Minimum -Maximum)
  $tm=($ys|Measure-Object -Minimum -Maximum)
  $n=0
  for($y=([int]$tm.Minimum-[int]$pad);$y -le [int]$tm.Maximum+$pad;$y++){
    for($x=([int]$lm.Minimum-[int]$pad);$x -le [int]$lm.Maximum+$pad;$x++){
      $dist=$pad*$pad; $inside=$false
      $k=$xs.Length-1
      for($i=0;$i -lt $xs.Length;$i++){
        $dx=$xs[$i]-$xs[$k]; $dy=$ys[$i]-$ys[$k]
        $u=$x+0.5-$xs[$k]; $v=$y+0.5-$ys[$k]
        if((($ys[$i] -gt $y) -ne ($ys[$k] -gt $y)) -and ($u -lt $v*$dx/$dy)){$inside=!$inside}
        $q=[Math]::Clamp(($u*$dx+$v*$dy)/($dx*$dx+$dy*$dy),0.0,1.0)
        $rx=$u-$dx*$q;$ry=$v-$dy*$q
        $dist=[Math]::Min($dist,$rx*$rx+$ry*$ry)
        $k=$i
      }
      if(!$inside -and $dist -ge ($pad*$pad)){continue}
      $w=if($inside){1.0}else{1.0-[Math]::Sqrt($dist)/$pad}
      $w=$w*$w*(3-2*$w)*$strength
      if($w -lt 0.002){continue}
      # Keep the exact painted brooch, let the fabric patch ease out just beyond the setting.
      $rad=[Math]::Sqrt([Math]::Pow(($x-406.5)/18.5,2)+[Math]::Pow(($y-266.5)/29.5,2))
      if($rad -le 1.03){continue}
      $w*=[math]::Min(1.0,($rad-1.03)/.18)
      $alpha=[int](255*$w)
      if($alpha -eq 0){continue}
      $alpha=255-[int]((255-$matte.GetPixel($x,$y).A)*(1.0-$w))
      $matte.SetPixel($x,$y,[Drawing.Color]::FromArgb($alpha,255,255,255))
      $a=$base.GetPixel($x+816,$y+368)
      $b=$art.GetPixel($x,$y)
      $r=[int]($a.R+($b.R-$a.R)*$w);$g=[int]($a.G+($b.G-$a.G)*$w);$blue=[int]($a.B+($b.B-$a.B)*$w)
      $base.SetPixel($x+816,$y+368,[Drawing.Color]::FromArgb($r,$g,$blue))
      $n++
    }
  }
  Write-Output "$area  $n px"
}
try {
  if($base.Width -ne 1672 -or $base.Height -ne 941 -or $art.Width -ne 640 -or $art.Height -ne 512){throw 'Dimensions changed'}
  # Identity and linework in the original are retained around the rim, cherry, fingers and jaw.
  Register-PaintPatch @(217,118,244,94,259,103,280,117,302,129,319,160,297,175,284,181,265,180,249,201,222,186,209,158) 10 'frame-side locks' 0.66
  Register-PaintPatch @(297,122,328,132,348,140,343,162,317,162) 7 'left neck shade' 0.70
  Register-PaintPatch @(289,177,308,163,319,164,317,167,304,172,293,181) 4 'cream edge' 0.78
  Register-PaintPatch @(364,149,385,149,412,125,421,148,426,167,419,190,406,234,400,237,393,232,396,208,381,200,372,179,360,169) 6 'neck warmth' 0.75
  Register-PaintPatch @(425,179,434,197,457,270,453,302,422,284,422,265,411,239) 8 'folds by clasp' 0.63
  Register-PaintPatch @(388,286,409,299,428,293,440,328,429,347,413,324,405,346,381,332) 14 'pin gather' 0.42
  Register-PaintPatch @(222,220,248,225,250,305,244,334,186,351,168,327,203,286) 15 'charcoal transitions' 0.48
  Register-PaintPatch @(182,364,226,352,251,338,258,359,271,388,234,392,203,410,165,430,144,428,148,410) 11 'shirt and bounced light' 0.94
  Register-PaintPatch @(249,283,254,284,255,322,263,351,278,385,276,390,260,368,246,335) 4 'glass contour' 0.84
  Register-PaintPatch @(341,404,351,405,339,428,336,437,333,448,330,437) 4 'stem' 0.58
  $base.Save($dest,[Drawing.Imaging.ImageFormat]::Png)
  $matte.Save((Join-Path $work '局部蒙版.png'),[Drawing.Imaging.ImageFormat]::Png)
}finally{$base.Dispose();$art.Dispose();$matte.Dispose()}
ffmpeg.exe -y -v error -nostdin -i $dest -vf 'crop=416:432:942:436,scale=624:648:flags=lanczos' -frames:v 1 "$work\核对.png"
ffmpeg.exe -y -v error -nostdin -i $src -i $dest -filter_complex "[0:v]crop=416:432:942:436,scale=624:648:flags=lanczos[a];[1:v]crop=416:432:942:436,scale=624:648:flags=lanczos[b];[a][b]hstack=inputs=2" -frames:v 1 "$dir\comparison.png"

