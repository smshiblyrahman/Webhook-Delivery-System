# Webhook Delivery System

A production-ready webhook delivery system with reliable delivery, retry mechanisms, exponential backoff, delivery tracking, signature verification, and dead letter queue handling.

## Features

- ✅ Reliable delivery with automatic retries
- ✅ Exponential backoff strategy with jitter
- ✅ Comprehensive delivery tracking
- ✅ HMAC signature verification
- ✅ Dead letter queue for failed deliveries
- ✅ Horizontal scalability with multiple workers
- ✅ Rate limiting and concurrency control
- ✅ Complete monitoring and observability

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Database**: PostgreSQL (for persistence)
- **Cache/Queue**: Redis (for job queue and rate limiting)
- **Queue Processing**: BullMQ
- **Web Framework**: Express.js
- **ORM**: Prisma
- **Validation**: Zod
- **Testing**: Jest
- **Cryptography**: Node.js crypto module

## Prerequisites

- Node.js 20+
- PostgreSQL 16+
- Redis 7+
- npm or yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd webhook-delivery-system
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Set up the database:
```bash
npm run prisma:generate
npm run prisma:migrate
```

## Running the Application

### Development Mode

Start the API server:
```bash
npm run dev
```

Start the worker (in a separate terminal):
```bash
npm run start:worker
```

### Production Mode

Build the project:
```bash
npm run build
```

Start the API server:
```bash
npm start
```

Start the worker:
```bash
npm run start:worker
```

## Docker Deployment

Start all services:
```bash
docker-compose up -d
```

This will start:
- API server on port 3000
- Worker process
- PostgreSQL on port 5432
- Redis on port 6379

## API Endpoints

### Subscriptions

- `POST /api/v1/subscriptions` - Create a webhook subscription
- `GET /api/v1/subscriptions` - List all subscriptions
- `GET /api/v1/subscriptions/:id` - Get subscription details
- `PUT /api/v1/subscriptions/:id` - Update subscription
- `DELETE /api/v1/subscriptions/:id` - Delete subscription
- `PATCH /api/v1/subscriptions/:id/toggle` - Toggle subscription active status

### Webhooks

- `POST /api/v1/webhooks/trigger` - Trigger a webhook event
- `GET /api/v1/webhooks/deliveries/:id` - Get delivery status
- `GET /api/v1/webhooks/stats` - Get delivery statistics
- `GET /api/v1/webhooks/dlq` - Get dead letter queue items
- `POST /api/v1/webhooks/dlq/:id/retry` - Retry a dead letter queue item

## Usage Examples

### Creating a Subscription

```bash
curl -X POST http://localhost:3000/api/v1/subscriptions \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/webhook",
    "events": ["user.created", "order.placed"]
  }'
```

### Triggering a Webhook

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

### Checking Delivery Status

```bash
curl http://localhost:3000/api/v1/webhooks/deliveries/{deliveryId}
```

## Testing

Run tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Run tests with coverage:
```bash
npm run test:coverage
```

## Project Structure

```
webhook-delivery-system/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── services/         # Business logic
│   ├── workers/          # Queue workers
│   ├── models/           # Type definitions
│   ├── middlewares/      # Express middlewares
│   ├── routes/           # Route definitions
│   ├── utils/            # Utility functions
│   └── app.ts            # Main application
├── prisma/               # Database schema
├── tests/                # Test files
└── docker-compose.yml    # Docker configuration
```

## Configuration

Key environment variables:

- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_HOST` - Redis host
- `REDIS_PORT` - Redis port
- `WEBHOOK_TIMEOUT` - HTTP request timeout (ms)
- `MAX_RETRY_ATTEMPTS` - Maximum retry attempts
- `INITIAL_RETRY_DELAY` - Initial retry delay (ms)
- `MAX_RETRY_DELAY` - Maximum retry delay (ms)
- `BACKOFF_MULTIPLIER` - Exponential backoff multiplier

## License

ISC
