param([ValidateSet("before","after","control","verify")][string]$Stage="after")
$ErrorActionPreference='Stop'
$van="E:\GAME\steamapps\common\Stellaris"
$mod="E:\Documents\Paradox Interactive\Stellaris\mod\Ethics and Civics Infinity"
if(Get-Process -Name 'stellaris' -ErrorAction SilentlyContinue){throw 'A Stellaris process is already running'}
$test=Join-Path $PSScriptRoot ("run-"+$Stage)
if(Test-Path -LiteralPath $test){throw 'Run directory already exists. Preserve it and choose a new stage.'}
New-Item -ItemType Directory -Path "$test\mod" -Force | Out-Null
$profile=@{enabled_mods=@();disabled_dlcs=@()}
if($Stage -ne 'control'){
 $profile.enabled_mods=@('mod/eci46.mod')
 $def='name="ECI 4.6 local check"'+[Environment]::NewLine+'path="'+$mod.Replace('\','/')+'"'+[Environment]::NewLine+'supported_version="4.6.*"'
 [IO.File]::WriteAllText("$test\mod\eci46.mod",$def)
}
[IO.File]::WriteAllText("$test\dlc_load.json",($profile | ConvertTo-Json -Depth 3))
[IO.File]::WriteAllText("$test\settings.txt",@'
graphics={
 size={ x=1280 y=720 }
 fullScreen=no
 borderless=no
 vsync=yes
}
sound_fx_volume=0.000000
music_volume=0.000000
master_volume=0.000000
language="l_simp_chinese"
'@)
$profileArg='-userdir="'+$test.Replace('\','/')+'"'
$p=Start-Process -FilePath "$van\stellaris.exe" -WorkingDirectory $van -ArgumentList @($profileArg,'-windowed','-skipintro','-debug_mode') -WindowStyle Hidden -PassThru
"Started PID=$($p.Id) stage=$Stage"
if($p.WaitForExit(6500)){"Exited: $($p.ExitCode)"}else{"Running: $($p.Id)"}
if(Test-Path -LiteralPath "$test\logs"){Get-ChildItem -LiteralPath "$test\logs" | Select-Object Name,Length}
