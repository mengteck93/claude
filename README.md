# Email Broadcast Tool

A single-tenant internal email broadcast tool for sending webinar invites, reminders, and product updates. Built with Next.js, TypeScript, Prisma, and BullMQ.

## Features

- ✅ Create and manage email campaigns with Markdown templates
- ✅ Upload recipients via CSV
- ✅ Send test emails before launching campaigns
- ✅ Background job processing with BullMQ and Redis
- ✅ Rate limiting and throttling (configurable)
- ✅ Auto-pause on high error rates
- ✅ Real-time progress tracking
- ✅ Campaign statistics and failure reporting
- ✅ Export failed emails to CSV
- ✅ Professional UI with DaisyUI

## Tech Stack

- **Frontend**: React 19 + Next.js 15 + TypeScript + TailwindCSS + DaisyUI
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Email**: Nodemailer (SMTP)
- **Job Queue**: BullMQ with Redis
- **Markdown**: marked

## Prerequisites

- Node.js 20+ and npm
- PostgreSQL database
- Redis server
- SMTP credentials (Gmail, SendGrid, etc.)

## Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd email-broadcast-tool
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**

   Copy `.env.example` to `.env` and update with your credentials:
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your settings:
   ```env
   # Database
   DATABASE_URL="postgresql://user:password@localhost:5432/email_broadcast?schema=public"

   # SMTP Configuration
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@yourdomain.com
   SMTP_PASS=your-app-specific-password
   SMTP_FROM_EMAIL=notifications@yourdomain.com
   SMTP_FROM_NAME=Your Company

   # Redis Configuration
   REDIS_HOST=localhost
   REDIS_PORT=6379
   REDIS_PASSWORD=

   # Email Rate Limiting
   EMAIL_RATE_LIMIT_PER_SECOND=5
   EMAIL_RATE_LIMIT_PER_MINUTE=200
   ERROR_THRESHOLD_PERCENT=20
   ERROR_THRESHOLD_WINDOW=50
   ```

4. **Set up the database**
   ```bash
   # Generate Prisma client
   npm run db:generate

   # Push schema to database
   npm run db:push

   # Seed with default email connector
   npm run db:seed
   ```

## Running the Application

You need to run two processes:

### 1. Start the Next.js development server
```bash
npm run dev
```

The web interface will be available at `http://localhost:3000`

### 2. Start the email worker (in a separate terminal)
```bash
npm run worker
```

The worker processes email jobs from the Redis queue.

## Usage Guide

### Creating a Campaign

1. Navigate to **Campaigns** page
2. Click **New Campaign**
3. Fill in campaign details:
   - Campaign name
   - Email subject
   - From name and email
   - Markdown content
4. Click **Create Campaign**

### Uploading Recipients

1. Prepare a CSV file with this format:
   ```csv
   email,name
   john@example.com,John Doe
   jane@example.com,Jane Smith
   ```

2. After creating a campaign, upload the CSV file
3. The system will validate emails and show a summary

### Sending Test Emails

1. Click **Send Test Email**
2. Enter your test email address
3. Check your inbox for the test email

### Launching the Campaign

1. After uploading recipients, click **Send Campaign**
2. Confirm the recipient count
3. The campaign will start sending in the background
4. Monitor progress on the campaign detail page

### Monitoring Progress

The campaign detail page shows:
- Real-time statistics (total, sent, failed, pending)
- Progress bar with completion percentage
- Auto-refresh every 10 seconds during sending
- Full recipient list with status
- Failed emails with error messages
- Export failures to CSV

## Campaign Statuses

- **draft**: Campaign created but not yet sent
- **sending**: Campaign is currently being sent
- **completed**: All emails sent successfully
- **paused**: Automatically paused due to high error rate
- **failed**: Campaign encountered critical errors

## Email Job Statuses

- **queued**: Job waiting to be processed
- **sending**: Job currently being sent
- **sent**: Email sent successfully
- **failed**: Email failed to send (includes error message)

## Rate Limiting

The system includes built-in rate limiting to avoid overwhelming SMTP servers:

- Configurable emails per second (default: 5)
- Configurable emails per minute (default: 200)
- Automatic throttling between sends
- BullMQ job concurrency set to 1

## Auto-Pause Feature

The worker automatically pauses campaigns if:
- Error rate exceeds threshold (default: 20%)
- Within a rolling window (default: last 50 sends)
- Campaign status changes to "paused"

## Database Schema

### EmailConnector
- Stores SMTP configuration
- Can have multiple connectors (only one active)
- Credentials stored (encrypt in production!)

### Campaign
- Campaign details and metadata
- Markdown template for email content
- Status tracking
- Linked to EmailConnector

### EmailJob
- Individual email send job
- Links to Campaign
- Tracks status and error messages
- Records send timestamp

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/campaigns` | List all campaigns (with optional status filter) |
| POST | `/api/campaigns` | Create new campaign |
| GET | `/api/campaigns/:id` | Get campaign details |
| PUT | `/api/campaigns/:id` | Update campaign |
| GET | `/api/campaigns/:id/stats` | Get campaign statistics |
| GET | `/api/campaigns/:id/failures` | Get failed emails |
| POST | `/api/campaigns/:id/upload` | Upload CSV recipients |
| POST | `/api/campaigns/:id/test` | Send test email |
| POST | `/api/campaigns/:id/send` | Start sending campaign |

## Project Structure

```
email-broadcast-tool/
├── app/                      # Next.js app directory
│   ├── api/                  # API routes
│   │   └── campaigns/        # Campaign endpoints
│   ├── campaigns/            # Campaign pages
│   │   ├── [id]/            # Campaign detail page
│   │   └── new/             # New campaign page
│   ├── globals.css          # Global styles
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Home page
├── lib/                     # Utility libraries
│   ├── prisma.ts           # Prisma client
│   ├── redis.ts            # Redis connection
│   ├── queue.ts            # BullMQ queue setup
│   ├── email.ts            # Email utilities
│   └── markdown.ts         # Markdown rendering
├── prisma/                  # Prisma schema and migrations
│   ├── schema.prisma       # Database schema
│   └── seed.ts             # Database seed
├── worker/                  # Background workers
│   └── email-worker.ts     # Email sending worker
├── .env                     # Environment variables
├── package.json            # Dependencies and scripts
└── README.md               # This file
```

## Development Tips

### Viewing the Queue

If you need to inspect the Redis queue:
```bash
# Connect to Redis CLI
redis-cli

# View all keys
KEYS *

# View queue jobs
LRANGE bull:email-queue:wait 0 -1
```

### Resetting the Database

```bash
# Drop all tables and recreate
npm run db:push -- --force-reset

# Re-seed
npm run db:seed
```

### Testing SMTP Connection

You can test your SMTP settings using a simple Node script or by sending a test email through the UI.

## Security Considerations (Production)

⚠️ **IMPORTANT**: This is a V1 internal tool. For production:

1. **Encrypt SMTP passwords** in the database
2. **Add authentication** (currently assumes logged-in user)
3. **Add authorization** (role-based access)
4. **Use environment-specific configs**
5. **Enable HTTPS** for all communications
6. **Sanitize markdown input** to prevent XSS
7. **Add rate limiting** on API endpoints
8. **Use connection pooling** for database
9. **Add comprehensive logging**
10. **Set up monitoring and alerts**

## Troubleshooting

### Worker not processing jobs
- Check Redis is running: `redis-cli ping`
- Check worker logs for errors
- Verify DATABASE_URL and REDIS_HOST in .env

### Emails not sending
- Verify SMTP credentials
- Check SMTP port and encryption settings
- For Gmail: use App Password, not regular password
- Check worker logs for detailed errors

### High error rates
- Check SMTP rate limits from provider
- Reduce EMAIL_RATE_LIMIT_PER_SECOND
- Verify email addresses are valid
- Check campaign is not paused

## License

Internal use only.
