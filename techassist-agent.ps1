# TechAssist device agent (Windows). Run daily with Task Scheduler.
# Copy the device URL from the app: Plan & team > Channels and agents.
$Url = "https://YOUR-PROJECT.supabase.co/functions/v1/ingest?kind=device&token=YOUR_INTAKE_TOKEN"
$os   = Get-CimInstance Win32_OperatingSystem
$disk = Get-PSDrive C
$av   = Get-MpComputerStatus -ErrorAction SilentlyContinue
$body = @{
  hostname     = $env:COMPUTERNAME
  os           = $os.Caption
  disk_free_gb = [math]::Round($disk.Free / 1GB, 1)
  antivirus_ok = [bool]$av.AntivirusEnabled
} | ConvertTo-Json
Invoke-RestMethod -Uri $Url -Method Post -Body $body -ContentType 'application/json'
