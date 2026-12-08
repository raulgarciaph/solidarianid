param(
	[switch]$IncludeGui,
	[switch]$IncludeSonar
)

# Start infrastructure for local monorepo development
$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $repoRoot

function Start-Compose {
	param(
		[Parameter(Mandatory = $true)] [string]$ComposeFile,
		[Parameter(Mandatory = $true)] [string]$Title,
		[string[]]$ExtraArgs = @()
	)

	if (-not (Test-Path $ComposeFile)) {
		Write-Host "Skipping $Title compose file not found ($ComposeFile)" -ForegroundColor Yellow
		return
	}

	Write-Host "Starting $Title..." -ForegroundColor Cyan
	docker compose -f $ComposeFile @ExtraArgs up -d
}

Write-Host "Starting SolidarianID monorepo infrastructure..." -ForegroundColor Green

# Ensure the shared overlay network exists before any compose file tries to use it
$networkExists = docker network ls --filter "name=^solidarian_network$" --format "{{.Name}}"
if ($networkExists -ne "solidarian_network") {
	Write-Host "Creating shared Docker network 'solidarian_network'..." -ForegroundColor Cyan
	docker network create solidarian_network
} else {
	Write-Host "Shared network 'solidarian_network' already exists." -ForegroundColor DarkGray
}

# All services share the single root .env.development file
$envArgs = @("--env-file", ".env.development")

# 1) Shared platform services (Kafka/Zookeeper + external network)
Start-Compose -ComposeFile "docker-compose.yml" -Title "Data Bus (Kafka/Zookeeper)" -ExtraArgs $envArgs

# 2) Service-specific infrastructure only (DB/Cache)
Start-Compose -ComposeFile "apps/community-service/docker-compose.yml" -Title "Community infra (Mongo/Redis/Neo4j)" -ExtraArgs $envArgs
Start-Compose -ComposeFile "apps/user-service/docker-compose.yml" -Title "User infra (Mongo/MySQL/Redis)" -ExtraArgs $envArgs
Start-Compose -ComposeFile "apps/plat-admin-service/docker-compose.yml" -Title "Admin infra (MySQL)" -ExtraArgs $envArgs
# Event-storage uses only hardcoded env values in its compose file — no env-file needed.
Start-Compose -ComposeFile "apps/event-storage/docker-compose.yml" -Title "Event Storage (KurrentDB)"

# Frontend compose currently has no infrastructure services, so it is intentionally skipped.

if ($IncludeGui) {
	Start-Compose -ComposeFile "docker-compose.gui.yml" -Title "GUI tools (Mongo Express/PHPMyAdmin/RedisInsight)" -ExtraArgs @("--env-file", ".env.gui")
}

if ($IncludeSonar) {
	Start-Compose -ComposeFile "docker-compose.sonar.yml" -Title "SonarQube"
}

Write-Host "`nInfrastructure startup completed." -ForegroundColor Green
Write-Host "Check status with: docker ps" -ForegroundColor Yellow
