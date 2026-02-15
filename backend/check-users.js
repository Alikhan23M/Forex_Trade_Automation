const { PrismaClient } = require('@prisma/client');

async function checkUsers() {
  const prisma = new PrismaClient();
  
  try {
    const users = await prisma.user.findMany();
    console.log('Existing users:');
    console.log(JSON.stringify(users, null, 2));
    
    const accounts = await prisma.account.findMany();
    console.log('\nExisting accounts:');
    console.log(JSON.stringify(accounts, null, 2));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();