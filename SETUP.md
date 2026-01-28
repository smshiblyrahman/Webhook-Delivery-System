# Setup Guide

## Quick Start

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your database and Redis configuration.

3. **Set Up Database**
   ```bash
   # Generate Prisma Client
   npm run prisma:generate
   
   # Run migrations
   npm run prisma:migrate
   ```

4. **Start PostgreSQL and Redis**
   
   Using Docker:
   ```bash
   docker run -d --name postgres -p 5432:5432 -e POSTGRES_PASSWORD=password -e POSTGRES_DB=webhook_db postgres:16-alpine
   docker run -d --name redis -p 6379:6379 redis:7-alpine
   ```
   
   Or use your existing PostgreSQL and Redis instances.

5. **Start the Application**
   
   Terminal 1 - API Server:
   ```bash
   npm run dev
   ```
   
   Terminal 2 - Worker:
   ```bash
   npm run start:worker
   ```

## Using Docker Compose

For a complete setup with all services:

```bash
docker-compose up -d
```

This starts:
- API server on port 3000
- Worker process
- PostgreSQL on port 5432
- Redis on port 6379

## Testing the Setup

1. **Create a webhook subscription:**
   ```bash
   curl -X POST http://localhost:3000/api/v1/subscriptions \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://webhook.site/your-unique-url",
       "events": ["user.created", "order.placed"]
     }'
   ```

2. **Trigger a webhook:**
   ```bash
   curl -X POST http://localhost:3000/api/v1/webhooks/trigger \
     -H "Content-Type: application/json" \
     -d '{
       "event": "user.created",
       "data": {
         "userId": "123",
         "email": "user@example.com"
       }
     }'
   ```

3. **Check delivery status:**
   Use the delivery ID from the subscription response to check status.

## Troubleshooting

### Path Alias Issues
If you encounter module resolution errors:
- Development: `tsx` handles path aliases automatically
- Production: Make sure to run `npm run build` which uses `tsc-alias` to transform paths

### Database Connection Issues
- Verify PostgreSQL is running: `pg_isready`
- Check DATABASE_URL in `.env` matches your PostgreSQL configuration
- Ensure the database exists: `createdb webhook_db`

### Redis Connection Issues
- Verify Redis is running: `redis-cli ping` (should return `PONG`)
- Check REDIS_HOST and REDIS_PORT in `.env`
- For Redis with password, set REDIS_PASSWORD in `.env`

### Worker Not Processing Jobs
- Ensure the worker process is running
- Check Redis connection
- Verify jobs are being queued (check BullMQ dashboard or logs)
- Check worker logs for errors

## Development Tips

- Use Prisma Studio to inspect the database: `npm run prisma:studio`
- Check worker logs for delivery attempts and retries
- Monitor Redis for queue status
- Use the health endpoint: `GET /health`
