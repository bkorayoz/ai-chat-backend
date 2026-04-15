import { PrismaClient, MessageRole } from '@prisma/client';

const prisma = new PrismaClient();

// Fixed UUIDs for copy-pasteable curl examples
const USERS = {
  admin: {
    id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    email: 'admin@appnation.com',
    name: 'Admin User',
    role: 'admin',
  },
  user: {
    id: 'f6e5d4c3-b2a1-4f0e-9d8c-7b6a5f4e3d2c',
    email: 'user@appnation.com',
    name: 'Test User',
    role: 'user',
  },
};

const CHATS = {
  weatherChat: {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Weather Discussion',
    userId: USERS.user.id,
  },
  generalChat: {
    id: '22222222-2222-4222-8222-222222222222',
    title: 'General Conversation',
    userId: USERS.user.id,
  },
  techChat: {
    id: '33333333-3333-4333-8333-333333333333',
    title: 'Tech Questions',
    userId: USERS.user.id,
  },
  adminChat: {
    id: '44444444-4444-4444-8444-444444444444',
    title: 'Admin Chat',
    userId: USERS.admin.id,
  },
};

async function main() {
  console.log('Seeding database...');

  // Upsert users
  for (const user of Object.values(USERS)) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: { email: user.email, name: user.name, role: user.role },
      create: user,
    });
  }
  console.log('Users seeded');

  // Upsert chats with staggered lastMessageAt for ordering test
  const now = new Date();
  const chatEntries = Object.values(CHATS);
  for (let i = 0; i < chatEntries.length; i++) {
    const chat = chatEntries[i];
    const lastMessageAt = new Date(now.getTime() - i * 3600_000); // 1 hour apart
    await prisma.chat.upsert({
      where: { id: chat.id },
      update: { title: chat.title, lastMessageAt },
      create: { ...chat, lastMessageAt },
    });
  }
  console.log('Chats seeded');

  // Seed messages for weather chat
  await seedMessages(CHATS.weatherChat.id, [
    { role: 'user', content: 'Hi there!' },
    { role: 'assistant', content: "Hello! I'm your AI assistant. How can I help you today?" },
    { role: 'user', content: 'What is the weather in Istanbul?' },
    { role: 'assistant', content: 'Based on the current weather data, Istanbul is 22°C and sunny with 55% humidity.' },
    { role: 'user', content: 'How about London?' },
    { role: 'assistant', content: 'London is currently 15°C and cloudy with 78% humidity.' },
  ]);

  // Seed messages for general chat
  await seedMessages(CHATS.generalChat.id, [
    { role: 'user', content: 'Hello, can you help me?' },
    { role: 'assistant', content: "Of course! I'm here to help. What do you need assistance with?" },
    { role: 'user', content: 'I need some information about AI chat systems.' },
    { role: 'assistant', content: 'AI chat systems typically consist of a frontend interface, a backend API, and an AI model provider. They handle message routing, context management, and response generation.' },
    { role: 'user', content: 'That makes sense, thanks!' },
    { role: 'assistant', content: "You're welcome! Is there anything else I can help you with?" },
  ]);

  // Seed messages for tech chat
  await seedMessages(CHATS.techChat.id, [
    { role: 'user', content: 'What is TypeScript?' },
    { role: 'assistant', content: 'TypeScript is a typed superset of JavaScript that compiles to plain JavaScript. It adds optional static typing and other features.' },
    { role: 'user', content: 'What about Prisma?' },
    { role: 'assistant', content: 'Prisma is a next-generation ORM for Node.js and TypeScript. It provides a type-safe database client, migrations, and a visual database browser.' },
  ]);

  // Seed messages for admin chat
  await seedMessages(CHATS.adminChat.id, [
    { role: 'user', content: 'System status check' },
    { role: 'assistant', content: 'All systems are running normally. Feature flags are loaded and the AI provider is responsive.' },
  ]);

  console.log('Messages seeded');
  console.log('Seeding completed successfully!');
}

async function seedMessages(
  chatId: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
) {
  // Delete existing messages for this chat to make seed idempotent
  await prisma.message.deleteMany({ where: { chatId } });

  const baseTime = new Date();
  for (let i = 0; i < messages.length; i++) {
    await prisma.message.create({
      data: {
        chatId,
        role: messages[i].role as MessageRole,
        content: messages[i].content,
        createdAt: new Date(baseTime.getTime() - (messages.length - i) * 60_000),
      },
    });
  }
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
