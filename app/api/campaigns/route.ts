import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/campaigns - List campaigns
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const campaigns = await prisma.campaign.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            emailJobs: true,
          },
        },
        emailJobs: {
          select: {
            status: true,
          },
        },
      },
    });

    // Calculate stats for each campaign
    const campaignsWithStats = campaigns.map((campaign) => {
      const totalJobs = campaign._count.emailJobs;
      const sent = campaign.emailJobs.filter((job) => job.status === 'sent').length;
      const failed = campaign.emailJobs.filter((job) => job.status === 'failed').length;
      const pending = campaign.emailJobs.filter((job) => job.status === 'queued').length;

      return {
        id: campaign.id,
        name: campaign.name,
        subject: campaign.subject,
        status: campaign.status,
        totalRecipients: campaign.totalRecipients,
        createdAt: campaign.createdAt,
        stats: {
          total: totalJobs,
          sent,
          failed,
          pending,
        },
      };
    });

    return NextResponse.json(campaignsWithStats);
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    );
  }
}

// POST /api/campaigns - Create campaign
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, subject, fromEmail, fromName, markdownTemplate } = body;

    if (!name || !subject || !fromEmail || !fromName || !markdownTemplate) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const campaign = await prisma.campaign.create({
      data: {
        name,
        subject,
        fromEmail,
        fromName,
        markdownTemplate,
        status: 'draft',
      },
    });

    return NextResponse.json(campaign, { status: 201 });
  } catch (error) {
    console.error('Error creating campaign:', error);
    return NextResponse.json(
      { error: 'Failed to create campaign' },
      { status: 500 }
    );
  }
}
