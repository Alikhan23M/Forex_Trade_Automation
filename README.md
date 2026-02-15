# Forex Navigator - Complete Trading Platform

A comprehensive Forex trading platform with real account integration, automated trade scheduling, and advanced risk management features.

## 🚀 Features

### Core Trading Features
- **Real Account Integration**: Connect with OANDA brokerage accounts
- **Automated Trade Scheduling**: Schedule trades based on time or market conditions
- **Technical Indicators**: RSI, MACD, EMA, and custom indicator support
- **Real-time Market Data**: Live price feeds and market analysis
- **Risk Management**: Advanced risk controls and position sizing

### Authentication & Security
- **JWT Authentication**: Secure token-based authentication
- **OAuth Integration**: Third-party authentication support
- **Rate Limiting**: Protection against abuse and DDoS attacks
- **Input Validation**: Comprehensive data validation and sanitization
- **Security Headers**: XSS, CSRF, and other attack protection

### Backend Services
- **Trade Execution Engine**: Reliable trade placement and management
- **Market Data Service**: Real-time price streaming
- **Scheduling Engine**: Condition-based trade automation
- **Background Jobs**: Automated trade processing and monitoring
- **Comprehensive Logging**: Detailed audit trails and performance monitoring

## 🏗️ Architecture

```
Forex Navigator
├── Frontend (React + TypeScript)
│   ├── Dashboard Components
│   ├── Trading Interface
│   ├── Authentication System
│   └── Real-time Updates
├── Backend (Node.js + Express)
│   ├── Authentication Service
│   ├── Market Data Service
│   ├── Trade Execution Service
│   ├── Scheduling Engine
│   └── Risk Management
├── Database (PostgreSQL + Prisma)
│   ├── User Management
│   ├── Trade History
│   ├── Account Data
│   └── Scheduling Rules
└── Infrastructure
    ├── Docker Containers
    ├── Nginx Proxy
    └── Redis Cache
```

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast builds
- **Tailwind CSS** for styling
- **Socket.IO** for real-time updates
- **React Query** for data fetching
- **Shadcn/UI** components

### Backend
- **Node.js 18+** with TypeScript
- **Express.js** REST API
- **Prisma ORM** with PostgreSQL
- **Socket.IO** for real-time communication
- **Redis** for caching and sessions
- **Winston** for logging

### Infrastructure
- **Docker** containerization
- **Nginx** reverse proxy
- **PostgreSQL 15** database
- **Redis 7** cache/database

## 📋 Prerequisites

- Node.js 18+
- Docker and Docker Compose
- PostgreSQL (if running without Docker)
- OANDA API credentials

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd forex-navigator-main
```

### 2. Environment Setup
```bash
# Copy environment example
cp .env.example .env

# Edit .env file with your configuration
nano .env
```

### 3. Docker Deployment (Recommended)
```bash
# Build and start all services
docker-compose up -d

# Initialize database
docker-compose exec backend npm run db:migrate
docker-compose exec backend npm run db:seed
```

### 4. Manual Installation
```bash
# Backend setup
cd backend
npm install
npm run build
npm run db:migrate
npm run db:seed

# Frontend setup
cd ..
npm install
npm run build
```

### 5. Start Development Servers
```bash
# Terminal 1: Backend
cd backend
npm run dev

# Terminal 2: Frontend
npm run dev
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DB_PASSWORD=your_secure_password
DATABASE_URL=postgresql://postgres:your_secure_password@localhost:5432/forex_navigator

# Authentication
JWT_SECRET=your_very_secure_jwt_secret_here_at_least_32_characters_long

# OANDA API
OANDA_API_KEY=your_oanda_api_key
OANDA_ACCOUNT_ID=your_oanda_account_id
OANDA_ENVIRONMENT=practice

# Application
NODE_ENV=development
PORT=3002
FRONTEND_URL=http://localhost:5173
```

### OANDA Account Setup

1. Create an account at [OANDA Developer](https://developer.oanda.com/)
2. Get your API key and account ID
3. Configure environment variables
4. Test connection through the application

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - User logout

### Trading
- `GET /api/trades` - List user trades
- `POST /api/trades` - Create new trade
- `GET /api/trades/:id` - Get trade details
- `PUT /api/trades/:id/close` - Close trade

### Accounts
- `GET /api/accounts` - List user accounts
- `POST /api/accounts` - Add new account
- `GET /api/accounts/:id/balance` - Get account balance

### Market Data
- `GET /api/market/prices` - Get current prices
- `GET /api/market/candles` - Get historical data
- `GET /api/market/instruments` - Get available instruments

### Scheduled Trades
- `GET /api/scheduled` - List scheduled trades
- `POST /api/scheduled` - Create scheduled trade
- `DELETE /api/scheduled/:id` - Cancel scheduled trade

## 🛡️ Security Features

### Authentication Security
- JWT token expiration and refresh
- Password hashing with bcrypt
- Session management
- OAuth integration support

### API Security
- Rate limiting (100 requests/15min)
- Input validation and sanitization
- SQL injection prevention
- XSS protection headers

### Data Security
- Encrypted database connections
- Secure password storage
- Audit logging
- Role-based access control

## 📈 Monitoring & Maintenance

### Health Checks
- `GET /api/health` - Application health status
- `GET /api/jobs/status` - Background job status

### Logging
- Structured JSON logging
- Error tracking and reporting
- Performance monitoring
- Security event logging

### Backup Strategy
```bash
# Database backup
docker-compose exec postgres pg_dump -U postgres forex_navigator > backup.sql

# Restore database
docker-compose exec -T postgres psql -U postgres forex_navigator < backup.sql
```

## 🔄 Deployment

### Production Deployment
```bash
# Build production images
docker-compose -f docker-compose.yml build

# Deploy to production
docker-compose -f docker-compose.yml up -d

# Monitor services
docker-compose logs -f
```

### Scaling Options
- Horizontal scaling with load balancer
- Database read replicas
- Redis cluster for caching
- CDN for static assets

## 🧪 Testing

### Running Tests
```bash
# Backend tests
cd backend
npm run test

# Frontend tests
npm run test

# Integration tests
npm run test:integration
```

### Test Coverage
- Unit tests for business logic
- Integration tests for API endpoints
- End-to-end tests for critical flows
- Performance testing for trading operations

## 📚 Documentation

### API Documentation
Swagger/OpenAPI documentation available at `/api/docs` when running in development mode.

### Code Documentation
- JSDoc comments throughout the codebase
- TypeScript type definitions
- Inline code comments for complex logic

## 🆘 Troubleshooting

### Common Issues

**Database Connection Failed**
```bash
# Check database container
docker-compose ps postgres

# View logs
docker-compose logs postgres
```

**Authentication Errors**
- Verify JWT secret length (minimum 32 characters)
- Check token expiration settings
- Ensure proper CORS configuration

**OANDA API Issues**
- Verify API key and account ID
- Check OANDA environment (practice/live)
- Review OANDA rate limits

### Support Resources
- GitHub Issues for bug reports
- Documentation updates
- Community discussion forums

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚠️ Disclaimer

This software is provided for educational purposes only. Trading Forex involves substantial risk of loss. Past performance is not indicative of future results. Do not risk money you cannot afford to lose.

---

**Happy Trading! 📈**