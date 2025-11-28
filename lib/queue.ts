import { Queue } from 'bullmq';
import connection from './redis';

export interface EmailJobData {
  emailJobId: string;
  campaignId: string;
  toEmail: string;
  toName?: string;
  subject: string;
  fromEmail: string;
  fromName: string;
  htmlContent: string;
}

export const emailQueue = new Queue<EmailJobData>('email-queue', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      count: 1000,
      age: 24 * 3600, // 24 hours
    },
    removeOnFail: {
      count: 5000,
    },
  },
});
