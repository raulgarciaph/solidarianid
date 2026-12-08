Write-Host "Deteniendo contenedores..."
docker stop $(docker ps -aq) 2>$null

Write-Host "Eliminando contenedores..."
docker rm $(docker ps -aq) 2>$null

Write-Host "Eliminando imágenes..."
docker rmi $(docker images -aq) -f 2>$null

Write-Host "Eliminando volúmenes..."
docker volume rm $(docker volume ls -q) 2>$null

Write-Host "Eliminando redes (excepto las por defecto)..."
docker network rm $(docker network ls -q) 2>$null

Write-Host "Limpiando caché de builds..."
docker builder prune -a -f

Write-Host "Limpieza completa de Docker..."
docker system prune -a --volumes -f

Write-Host "Docker limpiado completamente."