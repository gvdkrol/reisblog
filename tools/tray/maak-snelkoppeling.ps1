# Maakt de snelkoppeling "Reisblog" op het bureaublad en in het Startmenu, die de tray-app start.
# Met -Opstarten komt er ook een in de map Opstarten, zodat het icoon na het aanmelden klaarstaat.
#
#   powershell -ExecutionPolicy Bypass -File tools\tray\maak-snelkoppeling.ps1 [-Opstarten]

param([switch]$Opstarten)

$script = Join-Path $PSScriptRoot 'reisblog-tray.ps1'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$shell = New-Object -ComObject WScript.Shell

$places = @(
  [Environment]::GetFolderPath('Desktop'),
  (Join-Path ([Environment]::GetFolderPath('Programs')) '')
)
if ($Opstarten) { $places += [Environment]::GetFolderPath('Startup') }

foreach ($dir in $places) {
  $lnk = $shell.CreateShortcut((Join-Path $dir 'Reisblog.lnk'))
  $lnk.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
  $lnk.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`""
  $lnk.WorkingDirectory = $root
  $lnk.WindowStyle = 7   # geminimaliseerd: geen flits van een venster
  $lnk.IconLocation = "$env:SystemRoot\System32\shell32.dll,13"
  $lnk.Description = 'Reisblog: dev-omgeving, editor en publiceren vanuit het systeemvak'
  $lnk.Save()
  Write-Host "Snelkoppeling gemaakt: $($lnk.FullName)"
}
