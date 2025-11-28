import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/campaigns/:id/stats - Get campaign stats
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: {
        emailJobs: {
          select: {
            status: true,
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

    const total = campaign.emailJobs.length;
    const sent = campaign.emailJobs.filter((job) => job.status === 'sent').length;
    const failed = campaign.emailJobs.filter((job) => job.status === 'failed').length;
    const queued = campaign.emailJobs.filter((job) => job.status === 'queued').length;
    const sending = campaign.emailJobs.filter((job) => job.status === 'sending').length;

    const stats = {
      total,
      sent,
      failed,
      pending: queued + sending,
      queued,
      sending,
      completionPercentage: total > 0 ? Math.round(((sent + failed) / total) * 100) : 0,
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error fetching campaign stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
