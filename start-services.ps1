# ==============================================================================
# UrbanGlide — Manual Multi-Service Startup Script
# ==============================================================================
# Launches all 6 microservices in their own dedicated PowerShell windows.
# Start order:
#   1. eureka-server   (Port 8761)
#   2. auth-service     (Port 8090)
#   3. driver-service   (Port 8087)
#   4. payment-service  (Port 8088)
#   5. ride-service     (Port 8086)
#   6. api-gateway      (Port 8080)
# ==============================================================================

$root = $PSScriptRoot

# Locate Maven
$mvn = "mvn"
if (Test-Path "$env:TEMP\maven\apache-maven-3.9.6\bin\mvn.cmd") {
    $mvn = "$env:TEMP\maven\apache-maven-3.9.6\bin\mvn.cmd"
}

# Locate JDK (Check JAVA_HOME, jdk-21, jdk-17, or Adoptium)
$javaHome = $env:JAVA_HOME
if (-not $javaHome -or -not (Test-Path $javaHome)) {
    $candidates = @(
        "C:\Program Files\Java\jdk-21",
        "C:\Program Files\Java\jdk-17*",
        "C:\Program Files\Eclipse Adoptium\jdk-17.0.18.8-hotspot"
    )
    foreach ($cand in $candidates) {
        $resolved = Get-Item $cand -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($resolved -and (Test-Path $resolved.FullName)) {
            $javaHome = $resolved.FullName
            break
        }
    }
}

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ">> Starting UrbanGlide Microservices Stack Manually" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

function Start-Microservice($name, $port, $waitSec) {
    Write-Host "[STARTING] $name on port $port..." -ForegroundColor Yellow
    $cmd = "`$env:JAVA_HOME = '$javaHome'; `$env:SERVER_PORT = '$port'; & '$mvn' -f '$root\$name\pom.xml' spring-boot:run -Dspring-boot.run.arguments=--server.port=$port"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host '=== $name (Port $port) ===' -ForegroundColor Green; $cmd"
    Write-Host "  Waiting $waitSec seconds for $name to initialize..." -ForegroundColor Gray
    Start-Sleep -Seconds $waitSec
}

# 1. Service Discovery
Start-Microservice "eureka-server" 8761 15

# 2. Authentication
Start-Microservice "auth-service" 8090 10

# 3. Driver Fleet - Instance 1 (Port 8087)
Start-Microservice "driver-service" 8087 10

# 4. Driver Fleet - Instance 2 (Port 8089) [Client-Side Load Balancing Demo]
Start-Microservice "driver-service" 8089 10

# 5. Payment
Start-Microservice "payment-service" 8088 10

# 6. Ride Dispatch
Start-Microservice "ride-service" 8086 10

# 7. API Gateway
Start-Microservice "api-gateway" 8080 8

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host "All 7 microservice instances launched in separate console windows!" -ForegroundColor Green
Write-Host "- Eureka Dashboard     : http://localhost:8761" -ForegroundColor Cyan
Write-Host "- API Gateway (lb)     : http://localhost:8080" -ForegroundColor Cyan
Write-Host "- Driver Service (Node 1): http://localhost:8087" -ForegroundColor Cyan
Write-Host "- Driver Service (Node 2): http://localhost:8089 [Load Balanced]" -ForegroundColor Cyan
Write-Host "- Frontend Web App     : Run 'npm run dev' inside frontend/ -> http://localhost:5173" -ForegroundColor Cyan
Write-Host "- Verify Load Balancer : Run .\test-load-balancing.ps1" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Green
