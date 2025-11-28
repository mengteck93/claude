import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export function createTransporter(config: EmailConfig): Transporter {
  return nodemailer.createTransport(config);
}

export async function sendEmail(
  transporter: Transporter,
  options: {
    from: string;
    to: string;
    subject: string;
    html: string;
  }
) {
  return await transporter.sendMail(options);
}
