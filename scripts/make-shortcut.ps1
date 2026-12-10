# Creates (or updates) an "Automata Gym" shortcut on the desktop.
# It starts the built app (dist/) with the project's own Electron, without a console window.
# Run "npm run build" first so dist/ is up to date.
$root = Split-Path -Parent $PSScriptRoot
$electron = Join-Path $root 'node_modules\electron\dist\electron.exe'
$icon = Join-Path $root 'build\icon.ico'
if (-not (Test-Path $electron)) { throw "Electron not found at $electron. Run npm install first." }
if (-not (Test-Path (Join-Path $root 'dist\index.html'))) { throw 'dist\index.html is missing. Run npm run build first.' }
$shell = New-Object -ComObject WScript.Shell
$targets = @([Environment]::GetFolderPath('Desktop'))
foreach ($dir in $targets) {
  $lnk = $shell.CreateShortcut((Join-Path $dir 'Automata Gym.lnk'))
  $lnk.TargetPath = $electron
  $lnk.Arguments = "`"$root`""
  $lnk.WorkingDirectory = $root
  $lnk.IconLocation = "$icon,0"
  $lnk.Description = 'Automata Gym: INHN0013 trainer'
  $lnk.Save()
  Write-Output "Shortcut written: $(Join-Path $dir 'Automata Gym.lnk')"
}
