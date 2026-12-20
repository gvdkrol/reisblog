# Reisblog in het systeemvak (tray): de bedieningsapp (tools/launcher) zonder zwart venster.
#
# Start de bedieningsapp onzichtbaar op de achtergrond en zet een icoon rechtsonder bij de klok.
# Klik op het icoon voor het menu: dev-omgeving starten/stoppen, editor en site openen,
# wijzigingen bekijken, committen en pushen, en alles afsluiten. Alle acties gaan via de
# bedieningsapp (localhost:5170), dus het gedrag is hetzelfde als op die pagina.
#
# Starten: snelkoppeling "Reisblog" (maak die met maak-snelkoppeling.ps1). Niets te installeren:
# alleen Windows PowerShell 5.1 en Node, die er al zijn.

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing, Microsoft.VisualBasic

# ---------- één exemplaar ----------
$createdNew = $false
$mutex = New-Object System.Threading.Mutex($true, 'Local\ReisblogTray', [ref]$createdNew)
if (-not $createdNew) {
  # Draait al: open alleen de bedieningspagina.
  Start-Process 'http://localhost:5170'
  exit
}

$LogFile = Join-Path $env:TEMP 'reisblog-tray.log'
function Write-TrayLog($text) {
  try { Add-Content -Path $LogFile -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $text" -Encoding UTF8 } catch {}
}
Write-TrayLog 'Tray gestart'

$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Api = 'http://127.0.0.1:5170'   # niet localhost: dat probeert eerst IPv6 en wacht dan seconden
$LauncherProc = $null

# ---------- bedieningsapp starten (onzichtbaar) ----------
function Test-Launcher {
  try { Invoke-RestMethod "$Api/api/status" -TimeoutSec 2 | Out-Null; return $true } catch { return $false }
}

function Start-Launcher {
  if (Test-Launcher) { return }
  $node = (Get-Command node -ErrorAction SilentlyContinue).Source
  if (-not $node) { $node = 'C:\Program Files\nodejs\node.exe' }
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = $node
  $psi.Arguments = '"' + (Join-Path $Root 'tools\launcher\launcher.mjs') + '"'
  $psi.WorkingDirectory = $Root
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $script:LauncherProc = [System.Diagnostics.Process]::Start($psi)
  for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 250
    if (Test-Launcher) { return }
  }
}

# ---------- icoon (getekend, geen los bestand nodig) ----------
function New-TrayIcon([System.Drawing.Color]$color) {
  $bmp = New-Object System.Drawing.Bitmap 32, 32
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.FillEllipse((New-Object System.Drawing.SolidBrush $color), 1, 1, 30, 30)
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 2
  $g.DrawEllipse($pen, 6, 6, 20, 20)            # wereldbol
  $g.DrawEllipse($pen, 11, 6, 10, 20)
  $g.DrawLine($pen, 6, 16, 26, 16)
  $g.Dispose()
  return [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
}
$IconOff  = New-TrayIcon ([System.Drawing.Color]::FromArgb(120, 113, 108))  # grijs: dev uit
$IconOn   = New-TrayIcon ([System.Drawing.Color]::FromArgb(194, 65, 12))    # oranje: dev aan
$IconBusy = New-TrayIcon ([System.Drawing.Color]::FromArgb(217, 119, 6))    # geel: bezig

# ---------- tray en menu ----------
$tray = New-Object System.Windows.Forms.NotifyIcon
$tray.Icon = $IconOff
$tray.Text = 'Reisblog'
$tray.Visible = $true

$menu = New-Object System.Windows.Forms.ContextMenuStrip
function Add-Item($text, $action) {
  $item = New-Object System.Windows.Forms.ToolStripMenuItem $text
  if ($action) { $item.add_Click($action) }
  [void]$menu.Items.Add($item)
  return $item
}
function Add-Sep { [void]$menu.Items.Add((New-Object System.Windows.Forms.ToolStripSeparator)) }

$miStatus  = Add-Item 'Status ophalen…' $null
$miStatus.Enabled = $false
$miGit     = Add-Item '' $null
$miGit.Enabled = $false
Add-Sep
$miStart   = Add-Item '▶  Dev-omgeving starten' { Invoke-Action 'dev/start' 'Dev-omgeving starten…' }
$miStop    = Add-Item '■  Dev-omgeving stoppen' { Invoke-Action 'dev/stop' 'Dev-omgeving stoppen…' }
Add-Sep
$miEditor  = Add-Item 'Editor openen' { Start-Process 'http://localhost:5173/admin.html' }
$miSite    = Add-Item 'Site (lokaal) openen' { Start-Process 'http://localhost:5173/' }
$miPanel   = Add-Item 'Bedieningspagina openen' { Start-Process $Api }
$miPanel.Font = New-Object System.Drawing.Font($miPanel.Font, [System.Drawing.FontStyle]::Bold)
Add-Item 'Live site openen' { Start-Process 'https://rondjewereld.nl/reizen/' } | Out-Null
Add-Sep
$miPublish = Add-Item 'Committen en pushen…' { Publish-Changes }
Add-Sep
Add-Item 'Afsluiten (alles stoppen)' { Exit-Tray } | Out-Null

$tray.ContextMenuStrip = $menu
# Linksklik opent ook het menu; dubbelklik opent de bedieningspagina.
$tray.add_MouseClick({
  param($s, $e)
  if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) {
    $m = [System.Windows.Forms.NotifyIcon].GetMethod('ShowContextMenu', [System.Reflection.BindingFlags]'Instance,NonPublic')
    $m.Invoke($tray, $null)
  }
})
$tray.add_MouseDoubleClick({ Start-Process $Api })

function Show-Tip($text, $isError = $false) {
  $tray.BalloonTipTitle = 'Reisblog'
  $tray.BalloonTipText = $text
  $tray.BalloonTipIcon = if ($isError) { 'Error' } else { 'Info' }
  $tray.ShowBalloonTip(5000)
}

# ---------- status ----------
$script:Busy = $false
$script:DevOn = $false

function Update-Status {
  try {
    $s = Invoke-RestMethod "$Api/api/status" -TimeoutSec 3
  } catch {
    $miStatus.Text = 'Bedieningsapp reageert niet'
    $miGit.Text = 'Kies Afsluiten en start opnieuw'
    $tray.Icon = $IconOff
    return
  }
  $script:DevOn = [bool]$s.dev
  $busy = $script:Busy -or $s.busy
  $miStatus.Text = if ($busy) { 'Bezig…' } elseif ($s.dev) { 'Dev-omgeving draait' } else { 'Dev-omgeving staat uit' }
  $n = [int]$s.git.changes; $u = [int]$s.git.unpushed
  $parts = @()
  $parts += if ($n -eq 0) { 'geen wijzigingen' } elseif ($n -eq 1) { '1 gewijzigd bestand' } else { "$n gewijzigde bestanden" }
  if ($u -gt 0) { $parts += "$u commit(s) niet gepusht" }
  $miGit.Text = 'Git: ' + ($parts -join ', ')
  $miStart.Enabled = -not $s.dev -and -not $busy
  $miStop.Enabled = $s.dev -and -not $busy
  $miEditor.Enabled = $s.dev
  $miSite.Enabled = $s.dev
  $miPublish.Enabled = -not $busy -and ($n -gt 0 -or $u -gt 0)
  $tray.Icon = if ($busy) { $IconBusy } elseif ($s.dev) { $IconOn } else { $IconOff }
  $tip = "Reisblog: " + $(if ($s.dev) { 'dev aan' } else { 'dev uit' }) + ", $n wijziging(en)"
  $tray.Text = $tip.Substring(0, [Math]::Min(63, $tip.Length))
}

# ---------- acties op de achtergrond (het menu blijft bruikbaar) ----------
$script:Job = $null
function Invoke-Action($path, $label, $body = @{}) {
  if ($script:Busy) { Show-Tip 'Er loopt al een actie; even geduld.'; return }
  $script:Busy = $true
  $tray.Icon = $IconBusy
  $miStatus.Text = $label
  Write-TrayLog "Actie: $path"
  $ps = [PowerShell]::Create()
  [void]$ps.AddScript({
    param($url, $json)
    try {
      Invoke-RestMethod $url -Method Post -Body $json -ContentType 'application/json; charset=utf-8' `
        -Headers @{ 'x-reisblog' = '1' } -TimeoutSec 900
    } catch {
      [pscustomobject]@{ ok = $false; message = "Mislukt: $($_.Exception.Message)" }
    }
  }).AddArgument("$Api/api/$path").AddArgument([Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Compress)))
  $script:Job = @{ ps = $ps; handle = $ps.BeginInvoke() }
}

function Complete-Action {
  if (-not $script:Job -or -not $script:Job.handle.IsCompleted) { return }
  $r = $script:Job.ps.EndInvoke($script:Job.handle) | Select-Object -Last 1
  $script:Job.ps.Dispose()
  $script:Job = $null
  $script:Busy = $false
  Write-TrayLog "Klaar: $($r.message)"
  if ($r) { Show-Tip $r.message (-not $r.ok) }
  Update-Status
}

function Publish-Changes {
  Update-Status
  $msg = [Microsoft.VisualBasic.Interaction]::InputBox(
    "$($miGit.Text)`n`nOmschrijving van de wijzigingen (de commit-boodschap).`nEerst wordt gecontroleerd of de site goed bouwt; daarna gaat alles naar GitHub en komt het binnen een paar minuten online.",
    'Reisblog: committen en pushen', 'Reisblog bijgewerkt')
  if ([string]::IsNullOrWhiteSpace($msg)) { return }
  Invoke-Action 'publish' 'Bouwen, committen en pushen…' @{ message = $msg }
}

# ---------- afsluiten ----------
function Exit-Tray {
  $timer.Stop()
  try {
    Invoke-RestMethod "$Api/api/dev/stop" -Method Post -Headers @{ 'x-reisblog' = '1' } -TimeoutSec 20 | Out-Null
  } catch {}
  if ($script:LauncherProc -and -not $script:LauncherProc.HasExited) {
    & taskkill /PID $script:LauncherProc.Id /T /F | Out-Null
  }
  $tray.Visible = $false
  $tray.Dispose()
  [System.Windows.Forms.Application]::Exit()
}

# ---------- start ----------
$miStatus.Text = 'Bedieningsapp starten…'
Start-Launcher
Update-Status

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 1000
$script:Tick = 0
$timer.add_Tick({
  try {
    Complete-Action
    $script:Tick++
    if ($script:Tick % 5 -eq 0 -and -not $script:Busy) { Update-Status }
  } catch { Write-TrayLog "Fout: $($_.Exception.Message)" }
})
$timer.Start()

Write-TrayLog "Argumenten: $args"
if ($args -contains '--dev') { Invoke-Action 'dev/start' 'Dev-omgeving starten…' }

[System.Windows.Forms.Application]::Run()
$mutex.ReleaseMutex()
