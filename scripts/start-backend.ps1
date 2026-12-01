# ==============================================================================
# WEBORA Portfolio CMS - Backend Startup Helper
# Automatically loads .env and starts the Spring Boot backend
# ==============================================================================

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = (Resolve-Path (Join-Path $scriptDir "..")).Path
$backendDir = Join-Path $rootDir "portfolio-backend"
$envFile = Join-Path $rootDir ".env"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Starting WEBORA Portfolio CMS Backend (Spring Boot 3.5) " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Load .env if present
if (Test-Path $envFile) {
    Write-Host "[info] Loading environment variables from $envFile" -ForegroundColor Gray
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $val = $parts[1].Trim()
            if ($key) {
                [System.Environment]::SetEnvironmentVariable($key, $val, "Process")
            }
        }
    }
} else {
    Write-Host "[warn] .env file not found at $envFile. Using defaults." -ForegroundColor Yellow
}

# 2. Sane defaults if missing
if (-not [System.Environment]::GetEnvironmentVariable("SPRING_DATASOURCE_URL", "Process")) {
    $defaultUrl = "jdbc:sqlserver://localhost:1433;databaseName=PortfolioCMS;encrypt=true;trustServerCertificate=true"
    [System.Environment]::SetEnvironmentVariable("SPRING_DATASOURCE_URL", $defaultUrl, "Process")
}
if (-not [System.Environment]::GetEnvironmentVariable("SPRING_DATASOURCE_USERNAME", "Process")) {
    [System.Environment]::SetEnvironmentVariable("SPRING_DATASOURCE_USERNAME", "portfolio_app", "Process")
}
if (-not [System.Environment]::GetEnvironmentVariable("SPRING_DATASOURCE_PASSWORD", "Process")) {
    [System.Environment]::SetEnvironmentVariable("SPRING_DATASOURCE_PASSWORD", "change_me", "Process")
}
if (-not [System.Environment]::GetEnvironmentVariable("APP_UPLOAD_PROVIDER", "Process")) {
    [System.Environment]::SetEnvironmentVariable("APP_UPLOAD_PROVIDER", "local", "Process")
}
if (-not [System.Environment]::GetEnvironmentVariable("SWAGGER_ENABLED", "Process")) {
    [System.Environment]::SetEnvironmentVariable("SWAGGER_ENABLED", "true", "Process")
}

# Validate / fallback JWT_SECRET (must be >= 256-bit Base64)
$currentJwt = [System.Environment]::GetEnvironmentVariable("JWT_SECRET", "Process")
$isJwtValid = $false
if ($currentJwt -and -not $currentJwt.StartsWith("replace_with")) {
    try {
        $bytes = [System.Convert]::FromBase64String($currentJwt)
        if ($bytes.Length -ge 32) {
            $isJwtValid = $true
        }
    } catch {
        $isJwtValid = $false
    }
}
if (-not $isJwtValid) {
    $fallbackJwt = "d2Vib3JhLXNlY3VyZS1qd3Qtc2VjcmV0LWtleS0yMDI2LXN1cGVyLXN0cm9uZw=="
    Write-Host "[warn] Invalid or missing JWT_SECRET. Using secure local development secret." -ForegroundColor Yellow
    [System.Environment]::SetEnvironmentVariable("JWT_SECRET", $fallbackJwt, "Process")
}

$activeDbUrl = [System.Environment]::GetEnvironmentVariable("SPRING_DATASOURCE_URL", "Process")
$activeUser  = [System.Environment]::GetEnvironmentVariable("SPRING_DATASOURCE_USERNAME", "Process")
$activePort  = if ($env:PORT) { $env:PORT } else { "8080" }
$activeUpload= [System.Environment]::GetEnvironmentVariable("APP_UPLOAD_PROVIDER", "Process")

Write-Host "[info] Target Database : $activeDbUrl" -ForegroundColor Green
Write-Host "[info] Database User   : $activeUser" -ForegroundColor Green
Write-Host "[info] Backend Port    : $activePort" -ForegroundColor Green
Write-Host "[info] Upload Provider : $activeUpload" -ForegroundColor Green
Write-Host "----------------------------------------------------------" -ForegroundColor Gray

# 3. Launch Spring Boot
Push-Location $backendDir
try {
    Write-Host "[info] Executing: mvn spring-boot:run" -ForegroundColor Cyan
    mvn spring-boot:run @args
} finally {
    Pop-Location
}
