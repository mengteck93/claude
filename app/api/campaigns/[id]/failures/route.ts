import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/campaigns/:id/failures - Get failed emails
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const failures = await prisma.emailJob.findMany({
      where: {
        campaignId: id,
        status: 'failed',
      },
      select: {
        id: true,
        toEmail: true,
        toName: true,
        errorMessage: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(failures);
  } catch (error) {
    console.error('Error fetching failures:', error);
    return NextResponse.json(
      { error: 'Failed to fetch failures' },
      { status: 500 }
    );
  }
}
