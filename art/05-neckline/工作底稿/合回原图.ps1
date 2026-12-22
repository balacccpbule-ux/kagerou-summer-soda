$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$work=$PSScriptRoot
$dir=Split-Path -Path $work -Parent
$src=Join-Path (Split-Path -Parent $dir) '03-repair\v2.png'
$base=[Drawing.Bitmap]::new($src)
$art=[Drawing.Bitmap]::new((Join-Path $work 'A定位.png'))
$matte=[Drawing.Bitmap]::new(864,576)
$dest=Join-Path $dir '汽水放晴-局部修正v3.png'
# Apertures in the crop. Only these windows accept painted pixels from the new illustration.
function Register-PaintPatch([int[]]$coords, [double]$pad, [string]$area) {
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
      $w=$w*$w*(3-2*$w)
      if($w -lt 0.002){continue}
      $alpha=[int](255*$w)
      $matte.SetPixel($x,$y,[Drawing.Color]::FromArgb($alpha,255,255,255))
      $a=$base.GetPixel($x+704,$y+336)
      $b=$art.GetPixel($x,$y)
      $r=[int]($a.R+($b.R-$a.R)*$w);$g=[int]($a.G+($b.G-$a.G)*$w);$blue=[int]($a.B+($b.B-$a.B)*$w)
      $base.SetPixel($x+704,$y+336,[Drawing.Color]::FromArgb($r,$g,$blue))
      $n++
    }
  }
  Write-Output "$area  $n px"
}
try {
  if($base.Width -ne 1672 -or $base.Height -ne 941 -or $art.Width -ne 864 -or $art.Height -ne 576){throw 'Dimensions changed'}
  Register-PaintPatch @(322,130,346,116,362,124,393,152,421,163,439,179,436,196,420,201,407,210,398,210,380,212,367,225,344,210,331,174) 8 'hair and left neckline'
  Register-PaintPatch @(477,191,503,177,523,158,534,175,542,207,557,243,544,264,520,267,506,272,497,265,503,241,491,232,482,210) 8 'right neckline'
  Register-PaintPatch @(349,270,362,268,363,317,366,350,375,382,391,414,393,421,362,424,342,419,324,405,327,374,340,354,346,320) 7 'blouse behind the glass'
  $base.Save($dest,[Drawing.Imaging.ImageFormat]::Png)
  $matte.Save((Join-Path $work '局部蒙版.png'),[Drawing.Imaging.ImageFormat]::Png)
}finally{$base.Dispose();$art.Dispose();$matte.Dispose()}
ffmpeg.exe -y -v error -nostdin -i $dest -vf 'crop=500:464:918:386' -frames:v 1 "$work\核对.png"
ffmpeg.exe -y -v error -nostdin -i $src -i $dest -filter_complex "[0:v]crop=500:464:918:386[a];[1:v]crop=500:464:918:386[b];[a][b]hstack=inputs=2" -frames:v 1 "$dir\原图与修正版-左前右后.png"

