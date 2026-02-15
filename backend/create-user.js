const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function createMissingUser() {
  const prisma = new PrismaClient();
  
  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { id: '25d41ae3-111b-4795-8c86-3ede4e98d38d' }
    });
    
    if (existingUser) {
      console.log('User already exists:', existingUser);
      return;
    }
    
    // Create the missing user
    const hashedPassword = await bcrypt.hash('tempPassword123', 12);
    
    const newUser = await prisma.user.create({
      data: {
        id: '25d41ae3-111b-4795-8c86-3ede4e98d38d',
        email: 'missinguser@example.com',
        password: hashedPassword,
        name: 'Missing User',
        provider: 'local'
      }
    });
    
    console.log('Created user:', newUser);
  } catch (error) {
    console.error('Error creating user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createMissingUser();