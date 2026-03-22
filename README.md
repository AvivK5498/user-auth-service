# User Auth Service

Internal authentication microservice for session management and JWT token issuance.

## Stack
- Express.js (HTTP server)
- Redis (session storage)
- JWT (token authentication)
- Pino (structured logging)

## Environment Variables
- `REDIS_URL` — Redis connection string (default: `redis://localhost:6379`)
- `JWT_SECRET` — Secret key for JWT signing
- `PORT` — HTTP port (default: `3000`)

## API Endpoints
| Method | Path | Description |
|--------|------|-------------|
| POST | /api/auth/login | Authenticate and create session |
| POST | /api/auth/logout | Destroy session |
| GET | /api/auth/me | Get current user from session |
| POST | /api/auth/refresh | Refresh JWT token |
| GET | /health | Service health check |
