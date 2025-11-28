import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { parse } from 'csv-parse/sync';

// POST /api/campaigns/:id/upload - Upload CSV recipients
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Check if campaign exists and is in draft status
    const campaign = await prisma.campaign.findUnique({
      where: { id },
    });

    if (!campaign) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      );
    }

    if (campaign.status !== 'draft') {
      return NextResponse.json(
        { error: 'Cannot upload recipients to a campaign that is not in draft status' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    const csvContent = await file.text();

    // Parse CSV
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as Array<{ email: string; name?: string }>;

    if (records.length === 0) {
      return NextResponse.json(
        { error: 'CSV file is empty' },
        { status: 400 }
      );
    }

    // Validate email addresses
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails: string[] = [];
    const validRecords: Array<{ email: string; name?: string }> = [];

    records.forEach((record) => {
      if (!record.email || !emailRegex.test(record.email)) {
        invalidEmails.push(record.email || 'empty');
      } else {
        validRecords.push(record);
      }
    });

    if (validRecords.length === 0) {
      return NextResponse.json(
        {
          error: 'No valid email addresses found',
          invalidEmails,
        },
        { status: 400 }
      );
    }

    // Create email jobs
    const emailJobs = await prisma.$transaction(
      validRecords.map((record) =>
        prisma.emailJob.create({
          data: {
            campaignId: id,
            toEmail: record.email,
            toName: record.name || record.email,
            status: 'queued',
          },
        })
      )
    );

    // Update campaign total recipients
    await prisma.campaign.update({
      where: { id },
      data: {
        totalRecipients: emailJobs.length,
      },
    });

    return NextResponse.json({
      success: true,
      totalUploaded: emailJobs.length,
      invalidEmails: invalidEmails.length > 0 ? invalidEmails : undefined,
    });
  } catch (error) {
    console.error('Error uploading recipients:', error);
    return NextResponse.json(
      { error: 'Failed to upload recipients' },
      { status: 500 }
    );
  }
}
