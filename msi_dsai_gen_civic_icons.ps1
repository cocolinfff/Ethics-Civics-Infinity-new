Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'

$mod = $PSScriptRoot
$iconDir = Join-Path $mod 'gfx\interface\icons\governments\civics'
$previewDir = Join-Path $mod '_icon_analysis'
$size = 29
$scale = 4
$hiSize = $size * $scale
$black = [System.Drawing.Color]::FromArgb(255, 0, 0, 0)
$white = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)

New-Item -ItemType Directory -Force -Path $iconDir, $previewDir | Out-Null

function Clear-IconMaskArea($Graphics, [single]$X, [single]$Y, [single]$Width, [single]$Height) {
	$oldMode = $Graphics.CompositingMode
	$Graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
	$eraser = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::Transparent)
	$Graphics.FillRectangle($eraser, $X, $Y, $Width, $Height)
	$eraser.Dispose()
	$Graphics.CompositingMode = $oldMode
}

function Clear-IconMaskLine($Graphics, [single]$X1, [single]$Y1, [single]$X2, [single]$Y2, [single]$Width) {
	$oldMode = $Graphics.CompositingMode
	$Graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
	$eraser = [System.Drawing.Pen]::new([System.Drawing.Color]::Transparent, $Width)
	$eraser.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
	$eraser.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
	$Graphics.DrawLine($eraser, $X1, $Y1, $X2, $Y2)
	$eraser.Dispose()
	$Graphics.CompositingMode = $oldMode
}

function Draw-HuaiMingSilhouette($Graphics) {
	$fill = [System.Drawing.SolidBrush]::new($white)
	$Graphics.FillPolygon($fill, [System.Drawing.PointF[]]@(
		[System.Drawing.PointF]::new(8.9, 8.2),
		[System.Drawing.PointF]::new(9.6, 6.6),
		[System.Drawing.PointF]::new(10.8, 5.2),
		[System.Drawing.PointF]::new(12.4, 4.4),
		[System.Drawing.PointF]::new(14.5, 4.0),
		[System.Drawing.PointF]::new(16.6, 4.4),
		[System.Drawing.PointF]::new(18.2, 5.2),
		[System.Drawing.PointF]::new(19.4, 6.6),
		[System.Drawing.PointF]::new(20.1, 8.2),
		[System.Drawing.PointF]::new(18.7, 20.0),
		[System.Drawing.PointF]::new(10.3, 20.0)
	))
	$Graphics.FillRectangle($fill, 8.0, 20.1, 13.0, 1.5)
	$Graphics.FillRectangle($fill, 10.1, 21.8, 8.8, 1.4)
	Clear-IconMaskArea $Graphics 12.0 10.2 4.8 0.7
	Clear-IconMaskArea $Graphics 11.4 12.5 6.0 0.7
	Clear-IconMaskArea $Graphics 12.0 14.8 4.8 0.7
	$fill.Dispose()
}

function Draw-EconomistSilhouette($Graphics) {
	$fill = [System.Drawing.SolidBrush]::new($black)
	$Graphics.FillRectangle($fill, 5.8, 21.2, 17.7, 1.6)
	$Graphics.FillRectangle($fill, 7.1, 16.8, 3.0, 4.4)
	$Graphics.FillRectangle($fill, 12.0, 13.4, 3.0, 7.8)
	$Graphics.FillRectangle($fill, 16.9, 9.8, 3.0, 11.4)
	$arrow = [System.Drawing.Pen]::new($black, 1.8)
	$arrow.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
	$arrow.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
	$Graphics.DrawLine($arrow, 7.5, 14.8, 17.2, 6.7)
	$Graphics.FillPolygon($fill, [System.Drawing.PointF[]]@(
		[System.Drawing.PointF]::new(17.1, 5.4),
		[System.Drawing.PointF]::new(20.2, 5.9),
		[System.Drawing.PointF]::new(19.0, 8.9)
	))
	$arrow.Dispose()
	$fill.Dispose()
}

function Draw-BloodPrincipleSilhouette($Graphics) {
	$fill = [System.Drawing.SolidBrush]::new($white)
	$Graphics.FillPolygon($fill, [System.Drawing.PointF[]]@(
		[System.Drawing.PointF]::new(9.6, 8.4),
		[System.Drawing.PointF]::new(10.5, 5.8),
		[System.Drawing.PointF]::new(12.7, 7.2),
		[System.Drawing.PointF]::new(14.5, 4.3),
		[System.Drawing.PointF]::new(16.4, 7.2),
		[System.Drawing.PointF]::new(18.5, 5.8),
		[System.Drawing.PointF]::new(19.4, 8.4),
		[System.Drawing.PointF]::new(18.5, 9.6),
		[System.Drawing.PointF]::new(10.5, 9.6)
	))
	$Graphics.FillEllipse($fill, 11.0, 8.2, 7.0, 7.0)
	$Graphics.FillPolygon($fill, [System.Drawing.PointF[]]@(
		[System.Drawing.PointF]::new(7.1, 23.0),
		[System.Drawing.PointF]::new(8.4, 18.7),
		[System.Drawing.PointF]::new(11.2, 15.9),
		[System.Drawing.PointF]::new(17.8, 15.9),
		[System.Drawing.PointF]::new(20.6, 18.7),
		[System.Drawing.PointF]::new(21.9, 23.0)
	))
	# A cut through the crowned bust marks the society's rejection of native heroes.
	Clear-IconMaskLine $Graphics 8.0 6.8 21.0 19.6 2.0
	$fill.Dispose()
}

function New-IconMask([scriptblock]$DrawSymbol) {
	$hi = [System.Drawing.Bitmap]::new($hiSize, $hiSize, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
	$g = [System.Drawing.Graphics]::FromImage($hi)
	$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
	$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
	$g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
	$g.Clear([System.Drawing.Color]::Transparent)
	$g.ScaleTransform($scale, $scale)
	& $DrawSymbol $g
	$g.Dispose()

	$small = [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
	$sg = [System.Drawing.Graphics]::FromImage($small)
	$sg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
	$sg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
	$sg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
	$sg.DrawImage($hi, 0, 0, $size, $size)
	$sg.Dispose()
	$hi.Dispose()
	return ,$small
}

function Write-CivicIcon([string]$Name, [string]$BaseName, [System.Drawing.Color]$InkColor, [scriptblock]$DrawSymbol) {
	$basePath = Join-Path $iconDir "$BaseName.dds"
	$baseBytes = [System.IO.File]::ReadAllBytes($basePath)
	$height = [BitConverter]::ToInt32($baseBytes, 12)
	$width = [BitConverter]::ToInt32($baseBytes, 16)
	$fourCC = [System.Text.Encoding]::ASCII.GetString($baseBytes, 84, 4)
	$bitsPerPixel = [BitConverter]::ToInt32($baseBytes, 88)
	if ($width -ne $size -or $height -ne $size -or $fourCC -ne [string]::Empty -or $bitsPerPixel -ne 32) {
		throw "Unexpected civic base texture format: $basePath ($width x $height, $fourCC, $bitsPerPixel bpp)"
	}
	if ($baseBytes.Length -ne 128 + $size * $size * 4) {
		throw "Unexpected civic base texture byte count: $basePath"
	}

	$mask = New-IconMask $DrawSymbol
	$payload = New-Object byte[] (128 + $size * $size * 4)
	[Array]::Copy($baseBytes, 0, $payload, 0, 128)
	[Array]::Copy($baseBytes, 128, $payload, 128, $size * $size * 4)
	for ($y = 0; $y -lt $size; $y++) {
		for ($x = 0; $x -lt $size; $x++) {
			$maskPixel = $mask.GetPixel($x, $y)
			if ($maskPixel.A -eq 0) { continue }
			$i = 128 + (($y * $size + $x) * 4)
			$coverage = $maskPixel.A / 255.0
			$payload[$i] = [byte][Math]::Round($payload[$i] * (1.0 - $coverage) + $InkColor.B * $coverage)
			$payload[$i + 1] = [byte][Math]::Round($payload[$i + 1] * (1.0 - $coverage) + $InkColor.G * $coverage)
			$payload[$i + 2] = [byte][Math]::Round($payload[$i + 2] * (1.0 - $coverage) + $InkColor.R * $coverage)
		}
	}
	$mask.Dispose()

	$ddsPath = Join-Path $iconDir "$Name.dds"
	[System.IO.File]::WriteAllBytes($ddsPath, $payload)

	$basePreview = [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
	for ($y = 0; $y -lt $size; $y++) {
		for ($x = 0; $x -lt $size; $x++) {
			$i = 128 + (($y * $size + $x) * 4)
			$basePreview.SetPixel($x, $y, [System.Drawing.Color]::FromArgb([int]$payload[$i + 3], [int]$payload[$i + 2], [int]$payload[$i + 1], [int]$payload[$i]))
		}
	}
	$preview = [System.Drawing.Bitmap]::new(290, 290, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
	$pg = [System.Drawing.Graphics]::FromImage($preview)
	$pg.Clear([System.Drawing.Color]::FromArgb(255, 28, 30, 36))
	$pg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
	$pg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
	$pg.DrawImage($basePreview, 0, 0, 290, 290)
	$pg.Dispose()
	$previewPath = Join-Path $previewDir "${Name}_preview.png"
	$preview.Save($previewPath, [System.Drawing.Imaging.ImageFormat]::Png)
	$preview.Dispose()
	$basePreview.Dispose()
	Write-Output "$Name -> $ddsPath"
}

# National-culture civics use the blue-purple background with white symbols. Corporate civics use olive-yellow with black symbols.
Write-CivicIcon 'civic_huai_ming' '国民文化标准底色' $white ${function:Draw-HuaiMingSilhouette}
Write-CivicIcon 'civic_economist' '巨企标准底色' $black ${function:Draw-EconomistSilhouette}
Write-CivicIcon 'civic_blood_principle' '国民文化标准底色' $white ${function:Draw-BloodPrincipleSilhouette}
