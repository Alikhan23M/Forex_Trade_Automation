@echo off
setlocal enabledelayedexpansion

echo 🚀 Starting Forex Navigator Deployment...

:: Colors for output (Windows compatible)
set "GREEN=[INFO]"
set "YELLOW=[WARN]"
set "RED=[ERROR]"

:: Function to print status
:print_status
echo %GREEN% %~1
goto :eof

:print_warning
echo %YELLOW% %~1
goto :eof

:print_error
echo %RED% %~1
goto :eof

:: Check prerequisites
call :print_status "Checking prerequisites..."

:: Check Docker
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    call :print_error "Docker is not installed"
    exit /b 1
)

:: Check Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    call :print_error "Node.js is not installed"
    exit /b 1
)

call :print_status "All prerequisites satisfied"

:: Setup environment
call :print_status "Setting up environment..."

:: Check if .env file exists
if not exist ".env" (
    call :print_warning ".env file not found, copying from example..."
    copy .env.example .env
    
    call :print_warning "Please configure your .env file with proper values"
    call :print_warning "Required variables: DB_PASSWORD, JWT_SECRET, OANDA_API_KEY, OANDA_ACCOUNT_ID"
    pause
)

call :print_status "Environment configured"

:: Build services
call :print_status "Building services..."

:: Build backend
call :print_status "Building backend service..."
cd backend
call npm install
call npm run build
cd ..

:: Build frontend
call :print_status "Building frontend service..."
call npm install
call npm run build

call :print_status "Services built successfully"

:: Deploy with Docker
call :print_status "Deploying with Docker..."

:: Stop existing containers
call :print_status "Stopping existing containers..."
docker-compose down

:: Build and start services
call :print_status "Building and starting services..."
docker-compose up -d --build

:: Wait for services to be ready
call :print_status "Waiting for services to start..."
timeout /t 30 /nobreak >nul

:: Initialize database
call :print_status "Initializing database..."
docker-compose exec backend npm run db:migrate
docker-compose exec backend npm run db:seed

call :print_status "Docker deployment completed"

:: Health check
call :print_status "Performing health checks..."

:: Check if services are running
docker-compose ps | findstr "Up" >nul
if %errorlevel% equ 0 (
    call :print_status "All services are running"
) else (
    call :print_error "Some services failed to start"
    docker-compose ps
    exit /b 1
)

:: Check backend health
call :print_status "Checking backend health..."
timeout /t 10 /nobreak >nul
curl -f http://localhost:3002/api/health >nul 2>&1
if %errorlevel% equ 0 (
    call :print_status "Backend is healthy"
) else (
    call :print_warning "Backend health check failed, but services may still be starting"
)

call :print_status "Health checks completed"

:: Display deployment info
echo.
echo ==========================================
echo          DEPLOYMENT COMPLETE!
echo ==========================================
echo.
call :print_status "Services are now running:"
echo   • Frontend: http://localhost
echo   • Backend API: http://localhost:3002
echo   • Database: localhost:5432
echo   • Redis: localhost:6379
echo.
call :print_status "Useful commands:"
echo   • View logs: docker-compose logs -f
echo   • Stop services: docker-compose down
echo   • Restart services: docker-compose restart
echo   • View status: docker-compose ps
echo.
call :print_warning "Remember to:"
echo   • Configure your OANDA API credentials
echo   • Set up proper SSL certificates for production
echo   • Configure firewall rules
echo   • Set up monitoring and alerts
echo.

call :print_status "Deployment script completed successfully!"

pause