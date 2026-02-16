import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const PERMISSIONS_DATA = [
  // Registrations
  { code: 'REGISTRATIONS_CREATE', displayName: 'Create Registration', description: 'Allows the creation of new registration applications.' },
  { code: 'REGISTRATIONS_READ', displayName: 'View Registrations', description: 'Allows viewing details of existing registrations.' },
  { code: 'REGISTRATIONS_UPDATE', displayName: 'Edit Registration', description: 'Allows updating information on registrations.' },
  { code: 'REGISTRATIONS_DELETE', displayName: 'Delete Registration', description: 'Allows the deletion of registration records.' },
  
  // User Management
  { code: 'USER_MANAGEMENT_CREATE', displayName: 'Create User', description: 'Allows the creation of new user accounts.' },
  { code: 'USER_MANAGEMENT_READ', displayName: 'View Users', description: 'Allows viewing of user profiles and lists.' },
  { code: 'USER_MANAGEMENT_UPDATE', displayName: 'Edit User', description: 'Allows updating of user account details.' },
  { code: 'USER_MANAGEMENT_DELETE', displayName: 'Delete User', description: 'Allows the deletion of user accounts.' },
  
  // Payments
  { code: 'PAYMENTS_CREATE', displayName: 'Create Payment', description: 'Allows the creation and processing of payments.' },
  { code: 'PAYMENTS_READ', displayName: 'View Payments', description: 'Allows viewing of payment history and invoices.' },
  { code: 'PAYMENTS_UPDATE', displayName: 'Edit Payment', description: 'Allows updating of payment records.' },
  { code: 'PAYMENTS_DELETE', displayName: 'Delete Payment', description: 'Allows the deletion of payment records.' },
  
  // Compliance
  { code: 'COMPLIANCE_CREATE', displayName: 'Create Compliance', description: 'Allows the creation of compliance documents.' },
  { code: 'COMPLIANCE_READ', displayName: 'View Compliance', description: 'Allows viewing of compliance status.' },
  { code: 'COMPLIANCE_UPDATE', displayName: 'Edit Compliance', description: 'Allows updating of compliance information.' },
  { code: 'COMPLIANCE_DELETE', displayName: 'Delete Compliance', description: 'Allows the deletion of compliance records.' },
  
  // Reports
  { code: 'REPORTS_CREATE', displayName: 'Create Report', description: 'Allows generation of new reports.' },
  { code: 'REPORTS_READ', displayName: 'View Reports', description: 'Allows viewing of analytics and generated reports.' },
  { code: 'REPORTS_UPDATE', displayName: 'Edit Report', description: 'Allows configuration of report settings.' },
  { code: 'REPORTS_DELETE', displayName: 'Delete Report', description: 'Allows the deletion of saved reports.' },
  
  // Messages
  { code: 'MESSAGES_CREATE', displayName: 'Send Message', description: 'Allows sending of new messages.' },
  { code: 'MESSAGES_READ', displayName: 'View Messages', description: 'Allows reading of message history.' },
  { code: 'MESSAGES_UPDATE', displayName: 'Edit Message', description: 'Allows editing of draft messages.' },
  { code: 'MESSAGES_DELETE', displayName: 'Delete Message', description: 'Allows the deletion of messages.' },
  
  // Support Tickets
  { code: 'SUPPORT_TICKETS_CREATE', displayName: 'Create Tickets', description: 'This permission allows the creation of support tickets.' },
  { code: 'SUPPORT_TICKETS_READ', displayName: 'View Tickets', description: 'Allows viewing of support ticket history.' },
  { code: 'SUPPORT_TICKETS_UPDATE', displayName: 'Edit Tickets', description: 'Allows updating ticket status or comments.' },
  { code: 'SUPPORT_TICKETS_DELETE', displayName: 'Delete Tickets', description: 'Allows the deletion of support tickets.' },
  
  // Badge Creation
  { code: 'BADGE_CREATION_CREATE', displayName: 'Create Badge', description: 'Allows the creation of new system badges.' },
  { code: 'BADGE_CREATION_READ', displayName: 'View Badges', description: 'Allows viewing of available system badges.' },
  { code: 'BADGE_CREATION_UPDATE', displayName: 'Edit Badge', description: 'Allows updating of badge details.' },
  { code: 'BADGE_CREATION_DELETE', displayName: 'Delete Badge', description: 'Allows the deletion of system badges.' }
];

async function main() {
  console.log('🌱 Starting seed...');

  // 1. Create Permissions (32 total)
  const allPermissions = [];
  for (const permData of PERMISSIONS_DATA) {
    const permission = await prisma.permission.upsert({
      where: { code: permData.code },
      update: {
        displayName: permData.displayName,
        description: permData.description
      },
      create: {
        code: permData.code,
        displayName: permData.displayName,
        description: permData.description
      },
    });
    allPermissions.push(permission);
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
    update: {
      password: hashedPassword,
      active: true,
    },
    create: {
      email: 'admin@mutetaxes.com',
      name: 'Super Admin',
      password: hashedPassword,
      active: true,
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