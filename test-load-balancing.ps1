# ==============================================================================
# UrbanGlide — Load Balancing Verification Script
# ==============================================================================
# Demonstrates client-side load balancing via Spring Cloud LoadBalancer & Netflix Eureka.
# Routes 10 consecutive requests through API Gateway (http://localhost:8080/drivers/instance-info)
# and verifies traffic alternates between Driver Service Instance 1 (8087) and Instance 2 (8089).
# ==============================================================================

$gatewayUrl = "http://localhost:8080/drivers/instance-info"
$totalRequests = 10
$counts = @{ "8087" = 0; "8089" = 0; "other" = 0 }

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ">> UrbanGlide Load Balancer Verification (Round-Robin)" -ForegroundColor Cyan
Write-Host "   Target: $gatewayUrl via API Gateway lb://DRIVER-SERVICE" -ForegroundColor Gray
Write-Host "========================================================" -ForegroundColor Cyan

# 1. Check Gateway connectivity
try {
    $null = Invoke-RestMethod -Uri $gatewayUrl -Method Get -TimeoutSec 5
} catch {
    Write-Host "[ERROR] Could not connect to API Gateway at http://localhost:8080." -ForegroundColor Red
    Write-Host "        Please make sure services are running (run .\start-services.ps1)!" -ForegroundColor Yellow
    exit 1
}

Write-Host "`nSending $totalRequests requests through API Gateway...`n" -ForegroundColor Yellow

for ($i = 1; $i -le $totalRequests; $i++) {
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    try {
        $resp = Invoke-WebRequest -Uri $gatewayUrl -Method Get -UseBasicParsing -TimeoutSec 5
        $sw.Stop()
        $json = $resp.Content | ConvertFrom-Json
        $port = "$($json.port)"
        $servedBy = $resp.Headers["X-Served-By"]
        if (-not $servedBy) { $servedBy = "driver-service:$port" }

        if ($port -eq "8087") {
            $counts["8087"]++
            Write-Host ("  [Req {0:D2}] -> Handled by Instance 1 (Port {1}) | Header: {2} ({3} ms)" -f $i, $port, $servedBy, $sw.ElapsedMilliseconds) -ForegroundColor Green
        } elseif ($port -eq "8089") {
            $counts["8089"]++
            Write-Host ("  [Req {0:D2}] -> Handled by Instance 2 (Port {1}) | Header: {2} ({3} ms)" -f $i, $port, $servedBy, $sw.ElapsedMilliseconds) -ForegroundColor Magenta
        } else {
            $counts["other"]++
            Write-Host ("  [Req {0:D2}] -> Handled by Port {1} ({2} ms)" -f $i, $port, $sw.ElapsedMilliseconds) -ForegroundColor Yellow
        }
    } catch {
        $sw.Stop()
        Write-Host ("  [Req {0:D2}] -> Failed: {1}" -f $i, $_.Exception.Message) -ForegroundColor Red
    }
    Start-Sleep -Milliseconds 200
}

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host ">> Load Balancing Test Summary" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ("  Total Requests Sent : {0}" -f $totalRequests) -ForegroundColor White
Write-Host ("  Port 8087 (Node 1)  : {0} requests ({1:P0})" -f $counts["8087"], ($counts["8087"] / $totalRequests)) -ForegroundColor Green
Write-Host ("  Port 8089 (Node 2)  : {0} requests ({1:P0})" -f $counts["8089"], ($counts["8089"] / $totalRequests)) -ForegroundColor Magenta

if ($counts["8087"] -gt 0 -and $counts["8089"] -gt 0) {
    Write-Host "`n[SUCCESS] Load Balancing is ACTIVE and distributing traffic across multiple instances!" -ForegroundColor Green
} elseif ($counts["8087"] -gt 0 -or $counts["8089"] -gt 0) {
    Write-Host "`n[NOTE] Only 1 instance responded. Make sure BOTH Instance 1 (8087) and Instance 2 (8089) are running and registered in Eureka." -ForegroundColor Yellow
}
Write-Host "========================================================`n" -ForegroundColor Cyan
