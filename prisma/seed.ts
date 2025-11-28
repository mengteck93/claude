import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create default email connector
  const connector = await prisma.emailConnector.upsert({
    where: { id: 'default-connector' },
    update: {},
    create: {
      id: 'default-connector',
      name: 'Default SMTP Connector',
      smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
      smtpPort: parseInt(process.env.SMTP_PORT || '587'),
      encryption: 'tls',
      username: process.env.SMTP_USER || 'your-email@yourdomain.com',
      password: process.env.SMTP_PASS || 'app-specific-password',
      fromEmailDefault: process.env.SMTP_FROM_EMAIL || 'notifications@yourdomain.com',
      fromNameDefault: process.env.SMTP_FROM_NAME || 'Your Company',
      isActive: true,
    },
  });

  console.log('✓ Created default email connector:', connector.name);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
