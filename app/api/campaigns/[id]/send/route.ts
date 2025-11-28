import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { emailQueue } from '@/lib/queue';
import { renderMarkdown, wrapInEmailTemplate } from '@/lib/markdown';

// POST /api/campaigns/:id/send - Start sending campaign
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: {
        emailJobs: {
          where: {
            status: 'queued',
          },
        },
      },
    });

    if (!campaign) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      );
    }

    if (campaign.status === 'sending') {
      return NextResponse.json(
        { error: 'Campaign is already being sent' },
        { status: 400 }
      );
    }

    if (campaign.status === 'completed') {
      return NextResponse.json(
        { error: 'Campaign has already been sent' },
        { status: 400 }
      );
    }

    if (campaign.emailJobs.length === 0) {
      return NextResponse.json(
        { error: 'No recipients to send to' },
        { status: 400 }
      );
    }

    // Update campaign status to sending
    await prisma.campaign.update({
      where: { id },
      data: { status: 'sending' },
    });

    // Render markdown to HTML once
    const html = renderMarkdown(campaign.markdownTemplate);
    const emailHtml = wrapInEmailTemplate(html);

    // Add all email jobs to the queue
    const jobs = campaign.emailJobs.map((job) => ({
      name: `email-${job.id}`,
      data: {
        emailJobId: job.id,
        campaignId: campaign.id,
        toEmail: job.toEmail,
        toName: job.toName || undefined,
        subject: campaign.subject,
        fromEmail: campaign.fromEmail,
        fromName: campaign.fromName,
        htmlContent: emailHtml,
      },
    }));

    await emailQueue.addBulk(jobs);

    return NextResponse.json({
      success: true,
      message: 'Campaign started',
      totalJobs: campaign.emailJobs.length,
    });
  } catch (error) {
    console.error('Error starting campaign:', error);
    return NextResponse.json(
      { error: 'Failed to start campaign' },
      { status: 500 }
    );
  }
}
