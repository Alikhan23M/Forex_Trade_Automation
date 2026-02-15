#!/bin/bash

# Forex Navigator Deployment Script
# This script automates the deployment process

set -e  # Exit on any error

echo "🚀 Starting Forex Navigator Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed"
        exit 1
    fi
    
    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed"
        exit 1
    fi
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed"
        exit 1
    fi
    
    print_status "All prerequisites satisfied"
}

# Setup environment
setup_environment() {
    print_status "Setting up environment..."
    
    # Check if .env file exists
    if [ ! -f ".env" ]; then
        print_warning ".env file not found, copying from example..."
        cp .env.example .env
        
        print_warning "Please configure your .env file with proper values"
        print_warning "Required variables: DB_PASSWORD, JWT_SECRET, OANDA_API_KEY, OANDA_ACCOUNT_ID"
        read -p "Press Enter to continue after configuring .env file..."
    fi
    
    # Validate required environment variables
    if [ -z "$DB_PASSWORD" ] || [ -z "$JWT_SECRET" ]; then
        print_error "Missing required environment variables"
        print_error "Please set DB_PASSWORD and JWT_SECRET in .env file"
        exit 1
    fi
    
    print_status "Environment configured"
}

# Build services
build_services() {
    print_status "Building services..."
    
    # Build backend
    print_status "Building backend service..."
    cd backend
    npm install
    npm run build
    cd ..
    
    # Build frontend
    print_status "Building frontend service..."
    npm install
    npm run build
    
    print_status "Services built successfully"
}

# Deploy with Docker
deploy_docker() {
    print_status "Deploying with Docker..."
    
    # Stop existing containers
    print_status "Stopping existing containers..."
    docker-compose down
    
    # Build and start services
    print_status "Building and starting services..."
    docker-compose up -d --build
    
    # Wait for services to be ready
    print_status "Waiting for services to start..."
    sleep 30
    
    # Initialize database
    print_status "Initializing database..."
    docker-compose exec backend npm run db:migrate
    docker-compose exec backend npm run db:seed
    
    print_status "Docker deployment completed"
}

# Health check
health_check() {
    print_status "Performing health checks..."
    
    # Check if services are running
    if docker-compose ps | grep -q "Up"; then
        print_status "All services are running"
    else
        print_error "Some services failed to start"
        docker-compose ps
        exit 1
    fi
    
    # Check backend health
    print_status "Checking backend health..."
    sleep 10
    if curl -f http://localhost:3002/api/health > /dev/null 2>&1; then
        print_status "Backend is healthy"
    else
        print_warning "Backend health check failed, but services may still be starting"
    fi
    
    print_status "Health checks completed"
}

# Display deployment info
display_info() {
    echo
    echo "=========================================="
    echo "          DEPLOYMENT COMPLETE!"
    echo "=========================================="
    echo
    print_status "Services are now running:"
    echo "  • Frontend: http://localhost"
    echo "  • Backend API: http://localhost:3002"
    echo "  • Database: localhost:5432"
    echo "  • Redis: localhost:6379"
    echo
    print_status "Useful commands:"
    echo "  • View logs: docker-compose logs -f"
    echo "  • Stop services: docker-compose down"
    echo "  • Restart services: docker-compose restart"
    echo "  • View status: docker-compose ps"
    echo
    print_warning "Remember to:"
    echo "  • Configure your OANDA API credentials"
    echo "  • Set up proper SSL certificates for production"
    echo "  • Configure firewall rules"
    echo "  • Set up monitoring and alerts"
    echo
}

# Main deployment function
main() {
    check_prerequisites
    setup_environment
    build_services
    deploy_docker
    health_check
    display_info
}

# Handle script arguments
case "${1:-}" in
    "build")
        check_prerequisites
        setup_environment
        build_services
        ;;
    "deploy")
        deploy_docker
        health_check
        ;;
    "health")
        health_check
        ;;
    *)
        main
        ;;
esac

print_status "Deployment script completed successfully!"