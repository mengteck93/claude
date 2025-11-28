import { Worker, Job } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import connection from '../lib/redis';
import { createTransporter, sendEmail } from '../lib/email';
import type { EmailJobData } from '../lib/queue';

const prisma = new PrismaClient();

// Rate limiting configuration
const RATE_LIMIT_PER_SECOND = parseInt(process.env.EMAIL_RATE_LIMIT_PER_SECOND || '5');
const ERROR_THRESHOLD_PERCENT = parseInt(process.env.ERROR_THRESHOLD_PERCENT || '20');
const ERROR_THRESHOLD_WINDOW = parseInt(process.env.ERROR_THRESHOLD_WINDOW || '50');

// Track recent sends for error rate calculation
const recentSends: { success: boolean; timestamp: number }[] = [];

// Rate limiter: delay between jobs
let lastSendTime = 0;
const minDelayMs = 1000 / RATE_LIMIT_PER_SECOND;

async function shouldPauseCampaign(campaignId: string): Promise<boolean> {
  // Check error rate in the last ERROR_THRESHOLD_WINDOW sends
  const recentWindow = recentSends.slice(-ERROR_THRESHOLD_WINDOW);

  if (recentWindow.length < ERROR_THRESHOLD_WINDOW) {
    return false; // Not enough data yet
  }

  const errorCount = recentWindow.filter(send => !send.success).length;
  const errorRate = (errorCount / recentWindow.length) * 100;

  if (errorRate > ERROR_THRESHOLD_PERCENT) {
    console.error(`⚠️  High error rate detected: ${errorRate.toFixed(2)}%. Pausing campaign ${campaignId}`);

    // Update campaign status to paused
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'paused' },
    });

    return true;
  }

  return false;
}

async function processEmailJob(job: Job<EmailJobData>): Promise<void> {
  const { emailJobId, campaignId, toEmail, toName, subject, fromEmail, fromName, htmlContent } = job.data;

  // Rate limiting: ensure minimum delay between sends
  const now = Date.now();
  const timeSinceLastSend = now - lastSendTime;
  if (timeSinceLastSend < minDelayMs) {
    await new Promise(resolve => setTimeout(resolve, minDelayMs - timeSinceLastSend));
  }

  try {
    // Check if campaign is paused
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (campaign?.status === 'paused') {
      throw new Error('Campaign is paused');
    }

    // Update job status to sending
    await prisma.emailJob.update({
      where: { id: emailJobId },
      data: { status: 'sending' },
    });

    // Get active email connector
    const connector = await prisma.emailConnector.findFirst({
      where: { isActive: true },
    });

    if (!connector) {
      throw new Error('No active email connector found');
    }

    // Create transporter
    const transporter = createTransporter({
      host: connector.smtpHost,
      port: connector.smtpPort,
      secure: connector.encryption === 'ssl',
      auth: {
        user: connector.username,
        pass: connector.password,
      },
    });

    // Send email
    await sendEmail(transporter, {
      from: `${fromName} <${fromEmail}>`,
      to: toName ? `${toName} <${toEmail}>` : toEmail,
      subject,
      html: htmlContent,
    });

    // Update job status to sent
    await prisma.emailJob.update({
      where: { id: emailJobId },
      data: {
        status: 'sent',
        sentAt: new Date(),
      },
    });

    // Track success
    recentSends.push({ success: true, timestamp: Date.now() });
    lastSendTime = Date.now();

    console.log(`✓ Sent email to ${toEmail}`);

    // Check if campaign is complete
    const stats = await prisma.emailJob.groupBy({
      by: ['status'],
      where: { campaignId },
      _count: true,
    });

    const totalJobs = stats.reduce((sum, stat) => sum + stat._count, 0);
    const completedJobs = stats
      .filter(stat => stat.status === 'sent' || stat.status === 'failed')
      .reduce((sum, stat) => sum + stat._count, 0);

    if (completedJobs === totalJobs && campaign?.status === 'sending') {
      await prisma.campaign.update({
        where: { id: campaignId },
        data: { status: 'completed' },
      });
      console.log(`✓ Campaign ${campaignId} completed`);
    }

  } catch (error) {
    console.error(`✗ Failed to send email to ${toEmail}:`, error);

    // Track failure
    recentSends.push({ success: false, timestamp: Date.now() });

    // Update job status to failed
    await prisma.emailJob.update({
      where: { id: emailJobId },
      data: {
        status: 'failed',
        errorMessage: (error as Error).message,
      },
    });

    // Check error rate and potentially pause campaign
    await shouldPauseCampaign(campaignId);

    throw error; // Re-throw to let BullMQ handle retries
  }
}

// Create worker
const worker = new Worker<EmailJobData>('email-queue', processEmailJob, {
  connection,
  concurrency: 1, // Process one email at a time to respect rate limits
  limiter: {
    max: RATE_LIMIT_PER_SECOND,
    duration: 1000, // per second
  },
});

worker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on('failed', (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
});

worker.on('error', (err) => {
  console.error('Worker error:', err);
});

console.log('🚀 Email worker started');
console.log(`📧 Rate limit: ${RATE_LIMIT_PER_SECOND} emails/second`);
console.log(`⚠️  Error threshold: ${ERROR_THRESHOLD_PERCENT}% in ${ERROR_THRESHOLD_WINDOW} sends`);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing worker...');
  await worker.close();
  await prisma.$disconnect();
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, closing worker...');
  await worker.close();
  await prisma.$disconnect();
});
