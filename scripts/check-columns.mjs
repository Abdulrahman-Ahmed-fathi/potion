import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const cols = await prisma.$queryRawUnsafe(
    `SELECT column_name FROM information_schema.columns 
     WHERE table_name = 'Order' AND table_schema = 'public' 
     ORDER BY ordinal_position`
  );
  console.log('Order columns:', cols.map(r => r.column_name).join(', '));

  const tableExists = await prisma.$queryRawUnsafe(
    `SELECT table_name FROM information_schema.tables 
     WHERE table_schema = 'public' AND table_name = 'OrderEvent'`
  );
  console.log('OrderEvent table exists:', tableExists.length > 0);
}

main()
  .catch(e => { console.error('ERROR:', e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
