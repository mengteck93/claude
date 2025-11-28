import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { renderMarkdown, wrapInEmailTemplate } from '@/lib/markdown';
import { createTransporter, sendEmail } from '@/lib/email';

// POST /api/campaigns/:id/test - Send test email
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { testEmail } = body;

    if (!testEmail) {
      return NextResponse.json(
        { error: 'Test email address is required' },
        { status: 400 }
      );
    }

    const campaign = await prisma.campaign.findUnique({
      where: { id },
    });

    if (!campaign) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      );
    }

    // Get email connector (using default or campaign-specific)
    const connector = await prisma.emailConnector.findFirst({
      where: { isActive: true },
    });

    if (!connector) {
      return NextResponse.json(
        { error: 'No active email connector found' },
        { status: 500 }
      );
    }

    // Render markdown to HTML
    const html = renderMarkdown(campaign.markdownTemplate);
    const emailHtml = wrapInEmailTemplate(html);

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

    // Send test email
    await sendEmail(transporter, {
      from: `${campaign.fromName} <${campaign.fromEmail}>`,
      to: testEmail,
      subject: `[TEST] ${campaign.subject}`,
      html: emailHtml,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error sending test email:', error);
    return NextResponse.json(
      { error: 'Failed to send test email', details: (error as Error).message },
      { status: 500 }
    );
  }
}
