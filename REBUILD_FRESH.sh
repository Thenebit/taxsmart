#!/bin/bash
# TaxSmart GH — Complete Nuclear Rebuild Script
# Run from the taxsmart-gh folder:  chmod +x REBUILD_FRESH.sh && ./REBUILD_FRESH.sh

set -e
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  TaxSmart GH — Full Nuclear Rebuild${NC}"
echo -e "${BLUE}========================================${NC}"

echo -e "\n${YELLOW}[1/7] Stopping all containers...${NC}"
docker compose down --remove-orphans 2>/dev/null || docker-compose down --remove-orphans 2>/dev/null || true

echo -e "\n${YELLOW}[2/7] Removing all volumes (wiping database)...${NC}"
docker compose down -v 2>/dev/null || docker-compose down -v 2>/dev/null || true
docker volume rm $(docker volume ls -q | grep taxsmart) 2>/dev/null || true

echo -e "\n${YELLOW}[3/7] Removing all TaxSmart images...${NC}"
docker images | grep -i taxsmart | awk '{print $3}' | xargs docker rmi -f 2>/dev/null || true

echo -e "\n${YELLOW}[4/7] Clearing Docker build cache...${NC}"
docker builder prune -f 2>/dev/null || true

echo -e "\n${YELLOW}[5/7] Building fresh images (takes 4-6 minutes)...${NC}"
docker compose build --no-cache 2>/dev/null || docker-compose build --no-cache

echo -e "\n${YELLOW}[6/7] Starting all services...${NC}"
docker compose up -d 2>/dev/null || docker-compose up -d

echo -e "\n${YELLOW}[7/7] Waiting for backend to be ready...${NC}"
for i in $(seq 1 40); do
    if curl -sf http://localhost/health > /dev/null 2>&1; then
        echo -e "\n${GREEN}========================================${NC}"
        echo -e "${GREEN}  SUCCESS! TaxSmart GH is running.${NC}"
        echo -e "${GREEN}========================================${NC}"
        echo -e ""
        echo -e "  ${BLUE}Landing page:${NC}  http://localhost"
        echo -e "  ${BLUE}Admin panel:${NC}   http://localhost/txsmrt-gh-mgmt"
        echo -e ""
        echo -e "  ${YELLOW}Admin credentials:${NC}"
        echo -e "  Email:     admin@taxsmartgh.com"
        echo -e "  Password:  Admin@2026!TaxSmart#"
        echo -e ""
        echo -e "  ${YELLOW}To watch live logs:${NC}"
        echo -e "  docker compose logs -f backend"
        echo -e "${GREEN}========================================${NC}"
        exit 0
    fi
    printf "."
    sleep 3
done
echo -e "\n${RED}Startup timeout. Check logs: docker compose logs backend${NC}"
