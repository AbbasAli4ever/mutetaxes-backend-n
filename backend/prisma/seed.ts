import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const RESOURCES = [
  'REGISTRATIONS',
  'USER_MANAGEMENT',
  'PAYMENTS',
  'COMPLIANCE',
  'REPORTS',
  'MESSAGES',
  'SUPPORT_TICKETS',
  'BADGE_CREATION'
];

const ACTIONS = ['CREATE', 'READ', 'UPDATE', 'DELETE'];

async function main() {
  console.log('🌱 Starting seed...');

  // 1. Create Permissions (32 total)
  const allPermissions = [];
  for (const resource of RESOURCES) {
    for (const action of ACTIONS) {
      // Creates codes like: REGISTRATIONS_CREATE, PAYMENTS_DELETE, etc.
      const permissionCode = `${resource}_${action}`;
      
      const permission = await prisma.permission.upsert({
        where: { code: permissionCode },
        update: {},
        create: { code: permissionCode },
      });
      allPermissions.push(permission);
    }
  }
  console.log(`✅ Verified ${allPermissions.length} permissions.`);

  // 2. Create Admin Badge
  const adminBadge = await prisma.badge.upsert({
    where: { name: 'Admin' },
    update: {},
    create: { 
      name: 'Admin',
      displayName: 'Administrator',
      color: '#EF4444'
    },
  });

  // 3. Assign ALL permissions to Admin Badge
  // Clean existing permissions to avoid duplicates during re-seeding
  await prisma.badgePermission.deleteMany({
    where: { badgeId: adminBadge.id }
  });

  const badgePermissionData = allPermissions.map((perm) => ({
    badgeId: adminBadge.id,
    permissionId: perm.id,
  }));

  await prisma.badgePermission.createMany({
    data: badgePermissionData,
  });

  // 4. Create Admin User
  const hashedPassword = await bcrypt.hash('secure_password_123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@mutetaxes.com' },
    update: {},
    create: {
      email: 'admin@mutetaxes.com',
      name: 'Super Admin',
      password: hashedPassword,
    },
  });

  // 5. Assign Admin Badge to User
  await prisma.userBadge.upsert({
    where: {
      userId_badgeId: {
        userId: adminUser.id,
        badgeId: adminBadge.id,
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      badgeId: adminBadge.id,
    },
  });
  
  console.log(`✅ Seed complete. Admin user created: admin@mutetaxes.com`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });