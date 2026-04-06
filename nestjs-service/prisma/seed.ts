// Öğrenci: Eylül - 2021XXX
import { PrismaClient, EventCategory, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create users
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@beu.edu.tr' },
    update: {},
    create: {
      email: 'admin@beu.edu.tr',
      password: hashedPassword,
      name: 'Admin User',
      role: Role.ADMIN,
    },
  });

  const eylul = await prisma.user.upsert({
    where: { email: 'eylul@beu.edu.tr' },
    update: {},
    create: {
      email: 'eylul@beu.edu.tr',
      password: hashedPassword,
      name: 'Eylül',
      role: Role.USER,
    },
  });

  const ali = await prisma.user.upsert({
    where: { email: 'ali@beu.edu.tr' },
    update: {},
    create: {
      email: 'ali@beu.edu.tr',
      password: hashedPassword,
      name: 'Ali Yılmaz',
      role: Role.USER,
    },
  });

  // Create events
  const events = [
    {
      title: 'BEÜ Futbol Turnuvası',
      description: 'Üniversiteler arası futbol turnuvası',
      category: EventCategory.SPORT,
      city: 'Bitlis',
      date: new Date('2024-06-15T10:00:00Z'),
      maxParticipants: 30,
      organizerId: admin.id,
    },
    {
      title: 'Yazılım Hackathon',
      description: '24 saat sürecek kodlama maratonu',
      category: EventCategory.TECHNOLOGY,
      city: 'Bitlis',
      date: new Date('2024-07-01T09:00:00Z'),
      maxParticipants: 50,
      organizerId: eylul.id,
    },
    {
      title: 'Kampüs Konser Gecesi',
      description: 'Bahar şenliği konser etkinliği',
      category: EventCategory.MUSIC,
      city: 'Bitlis',
      date: new Date('2024-05-20T19:00:00Z'),
      maxParticipants: 200,
      organizerId: admin.id,
    },
    {
      title: 'Bilim ve Teknoloji Fuarı',
      description: 'Öğrenci projeleri sergileme etkinliği',
      category: EventCategory.SCIENCE,
      city: 'Van',
      date: new Date('2024-08-10T10:00:00Z'),
      maxParticipants: 100,
      organizerId: ali.id,
    },
    {
      title: 'Sanat Atölyesi',
      description: 'Resim ve heykel atölyesi',
      category: EventCategory.ART,
      city: 'Ankara',
      date: new Date('2024-09-05T14:00:00Z'),
      maxParticipants: 20,
      organizerId: eylul.id,
    },
    {
      title: 'Sosyal Sorumluluk Projesi',
      description: 'Topluma katkı sağlama etkinliği',
      category: EventCategory.SOCIAL,
      city: 'İstanbul',
      date: new Date('2024-10-15T08:00:00Z'),
      maxParticipants: 40,
      organizerId: admin.id,
    },
  ];

  for (const event of events) {
    await prisma.event.create({ data: event });
  }

  // Add some participants
  await prisma.eventParticipant.createMany({
    data: [
      { userId: eylul.id, eventId: 1 },
      { userId: ali.id, eventId: 1 },
      { userId: eylul.id, eventId: 2 },
      { userId: ali.id, eventId: 3 },
      { userId: eylul.id, eventId: 3 },
      { userId: ali.id, eventId: 4 },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Seed completed!');
  console.log(`   Created ${3} users and ${events.length} events`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
