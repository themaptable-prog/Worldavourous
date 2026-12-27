#requires -Version 5.1
[CmdletBinding()]
param(
 [ValidateSet('Menu','Check','Local','Deploy','Doctor')][string]$Mode='Menu',
 [switch]$Offline
)
$ErrorActionPreference = 'Stop'
$script:Step = 'startup'
$script:Release = '2026.12.28.2'
$script:NodeVersion = 'not detected'
$script:LastExit = '-'
$script:Reason = 'UNEXPECTED'
$script:Codes = '-'
$script:Checks = @()
$script:Config = 'wrangler.live.json'
$script:Base = $PSScriptRoot
$script:WindowsPlatform = ($env:OS -eq 'Windows_NT')
$script:Wrangler = Join-Path $PSScriptRoot 'node_modules/wrangler/bin/wrangler.js'
$oldMetrics=$env:WRANGLER_SEND_METRICS
$oldBanner=$env:WRANGLER_HIDE_BANNER
$env:WRANGLER_SEND_METRICS='false'
$env:WRANGLER_HIDE_BANNER='true'
$script:Hints = @{
 NODE='Install Node.js 24 LTS, reopen PowerShell and retry.'
 PACKAGE='Check npm access, disk space, package-lock.json and whether another terminal is using node_modules. Use the original extracted folder.'
 BUILD='Check that worker.js, public and the original wrangler.json are present. Re-extract into a fresh directory and retry Check.'
 LOGIN='Use browser login with the Cloudflare account that owns the zone. If an environment API token is active, verify its account and permissions.'
 ACCOUNT='Confirm membership and access to the correct Cloudflare account. Do not paste an API key or password here.'
 DNS='Verify the zone is active in Cloudflare. Check registrar nameservers and whether the requested hostname already serves another product.'
 MAIL='In Cloudflare, open Compute > Email Service > Email Sending. Check domain status and DNS. Workers Free only sends to verified destinations.'
 DEPLOY='Check Worker edit and route permissions, zone ownership, existing DNS, email binding and the selected account. Never remove a conflicting service blindly.'
 HEALTH='Deployment may already be live. Wait for DNS and TLS, then run Doctor before deploying again. Check the custom domain in Workers.'
 CHECK='Check the release files and tests. Re-extract with the directory structure intact.'
 UNEXPECTED='Check the current step and retry in a fresh PowerShell window.'
}
function Set-WorldStep([string]$Name,[string]$Reason) {
 $script:Step=$Name
 $script:Reason=$Reason
 $script:LastExit='-'
 $script:Codes='-'
 Write-Host ""
 Write-Host ("== "+$Name+" ==") -ForegroundColor Cyan
}
function Read-WorldValue([string]$Question,[string]$Default,[string]$Pattern) {
 do {
  $hint=if($Default){" [$Default]"}else{''}
  $answer=(Read-Host ($Question+$hint)).Trim()
  if(!$answer){$answer=$Default}
  if($answer -match $Pattern){return $answer}
  Write-Host 'Invalid format. Use the format shown in the prompt.' -ForegroundColor Yellow
 }while($true)
}
function Show-WorldReport([string]$Result) {
 # Deliberate allowlist. Never put user input, exception text, mail, tokens or full CLI output here.
 $lines=@(
  '--- WORLDAVOUROUS SUPPORT START ---'
  "release=$script:Release"
  "timeUTC=$([DateTime]::UtcNow.ToString('s'))Z"
  "mode=$Mode"
  "stage=$script:Step"
  "result=$Result"
  "powershell=$($PSVersionTable.PSVersion)"
  "node=$script:NodeVersion"
  'wrangler=4.177.0'
  "exit=$script:LastExit"
  "codes=$script:Codes"
  "checks=$($script:Checks -join ',')"
  '--- WORLDAVOUROUS SUPPORT END ---'
 )
 $msg=$lines -join [Environment]::NewLine
 Write-Host $msg
 try {
  $dir=Join-Path $script:Base '.setup'
  [void][IO.Directory]::CreateDirectory($dir)
  [IO.File]::WriteAllText((Join-Path $dir 'support.txt'),$msg)
  Write-Host 'Saved .setup/support.txt. Copy only the support block for troubleshooting.'
 }catch{Write-Host 'The report could not be saved. Copy the block above.'}
 if($Result -ne 'OK' -and $Mode -ne 'Check' -and (Get-Command Set-Clipboard -ErrorAction SilentlyContinue)){
  if((Read-Host 'Copy the support block to the clipboard? Type Y for yes') -eq 'Y'){
   try{Set-Clipboard -Value $msg}catch{Write-Host 'Please select the block above manually.'}
  }
 }
}
function Invoke-WorldProgram([string]$Exe,[string[]]$Arguments,[switch]$AllowFailure) {
 $prior=$ErrorActionPreference
 $ErrorActionPreference='Continue'
 try{
  $text=(& $Exe @Arguments 2>&1 | Out-String)
  $exit=$LASTEXITCODE
 }finally{$ErrorActionPreference=$prior}
 $script:LastExit=[int]$exit
 if($exit -ne 0){
  $matchesFound=[regex]::Matches($text,'(?i)(?:code[: =]+|HTTP[/0-9.]* +)([0-9]{3,6})\b|\b(EACCES|EPERM|ENOTFOUND|ECONNRESET|ETIMEDOUT|EINTEGRITY|ENOSPC|EAI_AGAIN|EBADENGINE|ELOCKVERIFY|ENOTCACHED|EUSAGE|MAIL_SEND_FAILED)\b')
  $safe=@($matchesFound | ForEach-Object { $_.Groups[1].Value+$_.Groups[2].Value } | Select-Object -Unique -First 6)
  if($safe.Count){$script:Codes=$safe -join ','}
  if(!$AllowFailure){
   if($text -match 'CNAME|hostname|already associated|zone not found'){ $script:Reason='DNS' }
   elseif($text -match 'send_email|Email Sending|sender address'){ $script:Reason='MAIL' }
   elseif($text -match 'Authentication error|not authenticated|10000'){ $script:Reason='LOGIN' }
   Write-Host 'The command failed. Local diagnostic lines below may identify your account. Do not send these lines.' -ForegroundColor Yellow
   if($script:Reason -notin @('LOGIN','ACCOUNT')){
    $local=$text -replace '\x1b\[[0-9;]*m','' -replace 'https?://\S+','[url]' -replace '(?i)[\w.+-]+@[\w.-]+','[email]' -replace '[A-Za-z0-9_+/=-]{24,}','[redacted]'
    @($local -split '\r?\n' | Where-Object {$_ -match '(?i)error|failed|denied|invalid|cannot|requires'} | Select-Object -First 4) | ForEach-Object { Write-Host $_ }
   }
   throw 'Command failed'
  }
 }
 return $text
}
function Initialize-WorldNode {
 Set-WorldStep 'Runtime check' 'NODE'
 $n=Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
 if(!$n -or [int]((& $n.Source -p 'parseInt(process.versions.node)' 2>$null)) -lt 22){
  if($script:WindowsPlatform -and $Mode -ne 'Check' -and !$Offline -and (Get-Command winget -ErrorAction SilentlyContinue)){
   Write-Host 'Node 24 LTS runs the local launcher and Cloudflare deployment tools. Installation changes your computer and may show a Windows approval prompt.'
   if((Read-Host 'Type INSTALL to install Node LTS using winget, or Enter to stop') -ceq 'INSTALL'){
    & winget install --exact --id OpenJS.NodeJS.LTS --source winget
    if($LASTEXITCODE -ne 0){throw 'Node install failed'}
    $env:Path += ';'+(Join-Path $env:ProgramFiles 'nodejs')
    $n=Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
   }
  }
 }
 if(!$n){throw 'No Node'}
 $script:NodeExe=$n.Source
 $script:NodeVersion=(& $script:NodeExe --version | Out-String).Trim()
 if($script:NodeVersion -notmatch '^v[0-9]+\.[0-9]+\.[0-9]+$' -or [version]($script:NodeVersion.Substring(1)) -lt [version]'22.13.0'){throw 'Wrong Node'}
 Write-Host "Node $script:NodeVersion found."
 $script:Checks+='node'
}
function Install-WorldTools {
 Set-WorldStep 'Install locked Cloudflare tooling' 'PACKAGE'
 Write-Host 'npm ci installs the pinned project packages in this extracted directory. It replaces only this project node_modules. No global CLI is installed.'
 $npmName=if($script:WindowsPlatform){'npm.cmd'}else{'npm'}
 $npm=(Get-Command $npmName -CommandType Application | Select-Object -First 1).Source
 $npmArgs=@('ci','--include=dev','--no-audit','--no-fund')
 if($Offline){$npmArgs+='--offline'}
 [void](Invoke-WorldProgram $npm $npmArgs)
 $script:Checks+='packages'
}
function Test-WorldBuild([string]$Path) {
 Set-WorldStep 'Application tests' 'CHECK'
 [void](Invoke-WorldProgram $script:NodeExe @('--test','tests/release.test.js'))
 $script:Checks+='tests'
 Set-WorldStep 'Compile Worker and check bindings without publishing' 'BUILD'
 [void](Invoke-WorldProgram $script:NodeExe @($script:Wrangler,'deploy','--dry-run','--config',$Path))
 $script:Checks+='dry-run'
 Write-Host 'Application tests and deployment compilation passed.' -ForegroundColor Green
}
function Get-WorldAccount {
 Set-WorldStep 'Cloudflare browser sign-in' 'LOGIN'
 Write-Host 'Sign in with the account managing your domain. Wrangler stores its own login locally. Never enter your password, API tokens or emailed sign-in links here.'
 $out=Invoke-WorldProgram $script:NodeExe @($script:Wrangler,'whoami','--json') -AllowFailure
 if($script:LastExit -ne 0){
  & $script:NodeExe $script:Wrangler login
  if($LASTEXITCODE -ne 0){throw 'Login failed'}
  $out=Invoke-WorldProgram $script:NodeExe @($script:Wrangler,'whoami','--json')
 }
 Set-WorldStep 'Select deployment account' 'ACCOUNT'
 $start=$out.IndexOf('{')
 $info=$out.Substring($start,$out.LastIndexOf('}')-$start+1) | ConvertFrom-Json
 $accounts=@($info.accounts)
 if(!$info.loggedIn -or !$accounts.Count){throw 'No accounts'}
 Write-Host ("Signed in as "+$info.email)
 for($i=0;$i -lt $accounts.Count;$i++){Write-Host ("{0}. {1}  ({2})" -f ($i+1),$accounts[$i].name,$accounts[$i].id)}
 do{$num=[int](Read-WorldValue 'Account number that owns the zone, for example 1' '1' '^[1-9][0-9]{0,3}$')}while($num -gt $accounts.Count)
 $account=$accounts[$num-1]
 if($account.id -notmatch '^[a-f0-9]{32}$'){throw 'Account unavailable'}
 $script:Checks+='account'
 return $account
}
function Test-WorldSite([string]$Origin) {
 Set-WorldStep 'Check public HTTPS, build, email binding and app shell' 'HEALTH'
 Write-Host 'Site checks do not send email. A new domain can take time to receive its certificate.'
 for($n=0;$n -lt 6;$n++){
  try{
   $r=Invoke-RestMethod -Uri "$Origin/api/health" -Method Get -TimeoutSec 12 -MaximumRedirection 0
   if($r.version -eq $script:Release -and $r.email -and $r.storage){
    $shell=Invoke-WebRequest -UseBasicParsing -Uri "$Origin/" -TimeoutSec 12 -MaximumRedirection 0
    if($shell.Content -match '/start.js'){
     $script:Checks+='https','release','database','email-binding','shell'
     Write-Host 'The site and binding checks passed. Confirm real delivery by requesting sign-in in the browser.' -ForegroundColor Green
     return
    }
   }
  }catch{}
  if($n -lt 5){Start-Sleep -Seconds 5}
 }
 throw 'Public health check did not pass'
}
function Write-WorldConfig($Account,[string]$Domain,[string]$Site,[string]$Sender,[string]$Worker) {
 $cfg=Get-Content -Raw 'wrangler.json' | ConvertFrom-Json
 $cfg.name=$Worker
 $cfg.vars.ORIGIN="https://$Site"
 $cfg.vars.FROM=$Sender
 $cfg | Add-Member -NotePropertyName 'account_id' -NotePropertyValue $Account.id
 $cfg | Add-Member -NotePropertyName 'routes' -NotePropertyValue @(@{pattern=$Site;custom_domain=$true})
 $cfg | Add-Member -NotePropertyName 'send_email' -NotePropertyValue @(@{name='EMAIL';allowed_sender_addresses=@($Sender)})
 [IO.File]::WriteAllText((Join-Path $script:Base $script:Config),($cfg | ConvertTo-Json -Depth 15),[Text.UTF8Encoding]::new($false))
}
function Publish-WorldApp {
 $account=Get-WorldAccount
 Set-WorldStep 'Choose site and check DNS' 'DNS'
 $dnsPattern='^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$'
 $previous=$null
 if(Test-Path $script:Config){$previous=Get-Content -Raw $script:Config | ConvertFrom-Json}
 $defaultSite='worldavourous.themaptable.com'
 $defaultName='worldavourous'
 if($previous){$defaultSite=([uri]$previous.vars.ORIGIN).Host;$defaultName=$previous.name}
 Write-Host 'Use the active Cloudflare DNS zone. Enter the root domain without https or a path. This script does not delete DNS records, change GoDaddy nameservers or change incoming mail.'
 $domain=(Read-WorldValue 'Cloudflare zone' 'themaptable.com' $dnsPattern).ToLowerInvariant()
 if(!$defaultSite.EndsWith(".$domain") -and $defaultSite -ne $domain){$defaultSite="worldavourous.$domain"}
 do{
  $site=(Read-WorldValue 'Public hostname for the app. A spare subdomain keeps the root website separate' $defaultSite $dnsPattern).ToLowerInvariant()
 }while($site -ne $domain -and !$site.EndsWith(".$domain"))
 $worker=(Read-WorldValue 'Dedicated Worker name. Use the same name for updates to retain account data' $defaultName '^[a-z][a-z0-9-]{1,49}$').ToLowerInvariant()
 if(Get-Command Resolve-DnsName -ErrorAction SilentlyContinue){
  $ns=@(Resolve-DnsName -Name $domain -Type NS -DnsOnly -ErrorAction SilentlyContinue | Where-Object {$_.Type -eq 'NS'} | ForEach-Object {$_.NameHost})
  Write-Host "Published nameservers: $($ns -join ', ')"
  if(!($ns -match 'cloudflare\.com\.?$')){
   Write-Host 'Cloudflare delegation could not be confirmed. Check the zone in Overview. If onboarding, copy its assigned nameservers into GoDaddy and preserve your existing DNS records. Wait until Active.'
   if((Read-Host 'For verified custom nameservers type ACTIVE. Enter stops here') -cne 'ACTIVE'){throw 'DNS readiness'}
  }
  $rr=@(Resolve-DnsName -Name $site -Type A -DnsOnly -ErrorAction SilentlyContinue | Where-Object {$_.Type -in @('A','CNAME')})
  if($rr.Count){
   Write-Host 'The hostname resolves already. Use it only for an existing Worldavourous deployment. A different domain can have a separate browser vault.' -ForegroundColor Yellow
   if((Read-Host 'Type UPDATE if this is your Worldavourous hostname. Enter stops') -cne 'UPDATE'){throw 'Existing hostname'}
  }
 }
 Set-WorldStep 'Verify sending domain' 'MAIL'
 Write-Host 'Cloudflare dashboard > Compute > Email Service > Email Sending > Onboard Domain. Select your zone and review the proposed sender DNS. Wait for verification. Leave inbound mail settings alone.'
 Write-Host 'Workers Free can only send to verified recipients. For other recipients Workers Paid is needed. This script never purchases a plan.'
 Write-Host 'Save the chosen sender and site name. Domain and account configuration is saved in wrangler.live.json, excluded from Git.'
 if((Read-Host 'Open the Cloudflare dashboard now? Type Y for yes') -eq 'Y'){Start-Process 'https://dash.cloudflare.com/'}
 if((Read-Host 'When sending is enabled for this zone type READY, or Enter to stop') -cne 'READY'){throw 'Mail pending'}
 $defaultSender="hello@$domain"
 if($previous -and $previous.vars.FROM -like "*@$domain"){$defaultSender=$previous.vars.FROM}
 $sender=(Read-WorldValue 'From address for login and invitation emails. Use an address on the sending zone' $defaultSender ('^[a-z0-9._%+-]+@'+[regex]::Escape($domain)+'$')).ToLowerInvariant()
 if($previous -and ($previous.name -ne $worker -or $previous.account_id -ne $account.id -or $previous.vars.ORIGIN -ne "https://$site")){
  Write-Host 'Changing the target may separate old accounts or device data from the new service. Back up local worlds first. The existing configuration will be preserved in .setup.' -ForegroundColor Yellow
  if((Read-Host 'Type CHANGE to select a different target or Enter to stop') -cne 'CHANGE'){return}
  [void][IO.Directory]::CreateDirectory((Join-Path $script:Base '.setup'))
  Copy-Item $script:Config (Join-Path $script:Base ('.setup/previous-'+[DateTime]::UtcNow.Ticks+'.json'))
 }
 Write-WorldConfig $account $domain $site $sender $worker
 Test-WorldBuild $script:Config
 Set-WorldStep 'Deploy approved Worker, Durable Object, static assets and HTTPS domain' 'DEPLOY'
 Write-Host ("Account: "+$account.name+" / "+$account.id)
 Write-Host "Worker: $worker   Website: https://$site   Sender: $sender"
 Write-Host 'This creates or updates the dedicated Worker and its SQLite Durable Object, changes its configured routes and publishes the public app shell. Keep the same Worker and hostname for future updates. Never choose another app as the target.'
 if((Read-Host 'Type DEPLOY to publish this configuration. Enter keeps the local configuration only') -cne 'DEPLOY'){
  Write-Host 'Stopped before publication. No site changes requested.';return
 }
 [void](Invoke-WorldProgram $script:NodeExe @($script:Wrangler,'deploy','--config',$script:Config,'--keep-vars'))
 $script:Checks+='deployed'
 Test-WorldSite "https://$site"
 Write-Host 'Save this address for future sessions. Use Account > Email a sign-in link on this browser. The link is single use and expires in 10 minutes.'
 if((Read-Host 'Open the site now for a real sign-in test? Y or Enter') -eq 'Y'){Start-Process "https://$site/"}
}
Push-Location $script:Base
$failed=$false
try{
 Write-Host 'Worldavourous 2026.12.28.2  |  Setup and recovery' -ForegroundColor Cyan
 if($Mode -eq 'Menu'){
  Write-Host '1  Open local app only (no account or Cloudflare needed)'
  Write-Host '2  Check installation and compile without publishing'
  Write-Host '3  Set up or update Cloudflare'
  Write-Host '4  Diagnose an existing deployment'
  Write-Host '5  Exit'
  $choice=Read-WorldValue 'Choose a number' '1' '^[1-5]$'
  if($choice -eq '5'){return}
  $Mode=@('Local','Check','Deploy','Doctor')[[int]$choice-1]
 }
 if($Mode -eq 'Doctor'){
  Set-WorldStep 'Find configured hostname' 'DNS'
  $site='worldavourous.themaptable.com'
  if(Test-Path $script:Config){$site=([uri](Get-Content -Raw $script:Config | ConvertFrom-Json).vars.ORIGIN).Host}
  $site=Read-WorldValue 'Hostname to check without https or path' $site '^([a-z0-9-]+\.)+[a-z]{2,63}$'
  Test-WorldSite "https://$site"
 }else{
  Initialize-WorldNode
  if($Mode -eq 'Local'){
   Set-WorldStep 'Local launch' 'NODE'
   & $script:NodeExe 'setup/local.mjs'
   if($LASTEXITCODE -ne 0){throw 'Local server failed'}
   return
  }
  Install-WorldTools
  Test-WorldBuild 'wrangler.json'
  if($Mode -eq 'Deploy'){Publish-WorldApp}
 }
 Show-WorldReport 'OK'
}catch{
 $failed=$true
 Write-Host ("Stopped at "+$script:Step) -ForegroundColor Red
 Write-Host $script:Hints[$script:Reason] -ForegroundColor Yellow
 Show-WorldReport $script:Reason
}finally{
 $env:WRANGLER_SEND_METRICS=$oldMetrics
 $env:WRANGLER_HIDE_BANNER=$oldBanner
 Pop-Location
}
if($failed){exit 1}
