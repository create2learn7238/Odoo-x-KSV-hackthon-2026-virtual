require('dotenv').config();

const knex = require('knex');
const bcrypt = require('bcryptjs');

const NEON_CONNECTION_STRING =
  process.env.DATABASE_URL ||
  'postgresql://neondb_owner:npg_kcXE5UfbTSu7@ep-snowy-night-aou6kqm1-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';

const db = knex({
  client: 'pg',
  connection: {
    connectionString: NEON_CONNECTION_STRING,
    ssl: { rejectUnauthorized: false },
  },
  pool: { min: 2, max: 10 },
  migrations: { tableName: 'knex_migrations', directory: './migrations' },
});

async function seed() {
  console.log('🌱 Seeding Neon database...');

  // Clear all tables in correct order (respect foreign keys)
  await db('notifications').del();
  await db('activity_logs').del();
  await db('invoices').del();
  await db('purchase_orders').del();
  await db('approvals').del();
  await db('quotation_items').del();
  await db('quotations').del();
  await db('rfq_vendors').del();
  await db('rfq_attachments').del();
  await db('rfq_items').del();
  await db('rfqs').del();
  await db('vendors').del();
  await db('users').del();

  const hash = (p) => bcrypt.hashSync(p, 10);

  // ── Insert Users and get back DB-generated IDs ──
  const users = await db('users').insert([
    { name: 'Admin User',          email: 'admin@vendorbridge.com',   password: hash('Admin@123'),   role: 'admin',                department: 'IT' },
    { name: 'Procurement Officer', email: 'officer@vendorbridge.com', password: hash('Officer@123'), role: 'procurement_officer', department: 'Procurement' },
    { name: 'Manager Approver',    email: 'manager@vendorbridge.com', password: hash('Manager@123'), role: 'manager',             department: 'Finance' },
    { name: 'Vendor Contact',      email: 'vendor@vendorbridge.com',  password: hash('Vendor@123'),  role: 'vendor',              department: null },
  ]).returning('*');

  const adminId   = users[0].id;
  const officerId = users[1].id;
  const managerId = users[2].id;

  console.log('✅ Users created');

  // ── Insert Vendors ──
  const vendors = await db('vendors').insert([
    {
      name: 'TechSupply Co.', email: 'contact@techsupply.com', phone: '9876543210',
      company_name: 'TechSupply Co. Pvt Ltd', gst_number: '27AABCT1332L1ZV',
      category: 'IT Hardware', status: 'active', rating: 4.5,
      contact_person: 'Ravi Kumar', city: 'Bengaluru', state: 'Karnataka',
      created_by: adminId,
    },
    {
      name: 'Office Essentials', email: 'sales@officeessentials.com', phone: '9123456780',
      company_name: 'Office Essentials Ltd', gst_number: '29AABCO1234L1ZV',
      category: 'Office Supplies', status: 'active', rating: 4.0,
      contact_person: 'Priya Sharma', city: 'Mumbai', state: 'Maharashtra',
      created_by: adminId,
    },
    {
      name: 'Global Freight', email: 'info@globalfreight.com', phone: '9988776655',
      company_name: 'Global Freight Services', gst_number: '06AABCG5678L1ZV',
      category: 'Logistics', status: 'active', rating: 3.8,
      contact_person: 'Amit Singh', city: 'Delhi', state: 'Delhi',
      created_by: adminId,
    },
  ]).returning('*');

  const v1 = vendors[0].id;
  const v2 = vendors[1].id;

  console.log('✅ Vendors created');

  // ── Insert RFQ ──
  const rfqs = await db('rfqs').insert([{
    rfq_number:  'RFQ-2024-001',
    title:       'Office Laptops Procurement',
    description: 'Procurement of 20 laptops for the engineering department',
    status:      'open',
    deadline:    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    department:  'Engineering',
    created_by:  officerId,
  }]).returning('*');

  const rfqId = rfqs[0].id;

  // ── Insert RFQ Items ──
  const rfqItems = await db('rfq_items').insert([{
    rfq_id:         rfqId,
    name:           'Laptop - Core i7, 16GB RAM, 512GB SSD',
    quantity:       20,
    unit:           'units',
    specifications: 'Windows 11, 15.6" display, backlit keyboard',
  }]).returning('*');

  const itemId = rfqItems[0].id;

  // ── Assign Vendors to RFQ ──
  await db('rfq_vendors').insert([
    { rfq_id: rfqId, vendor_id: v1, status: 'submitted' },
    { rfq_id: rfqId, vendor_id: v2, status: 'invited' },
  ]);

  console.log('✅ RFQ created');

  // ── Insert Quotation ──
  const quotations = await db('quotations').insert([{
    quotation_number: 'QT-2024-001',
    rfq_id:           rfqId,
    vendor_id:        v1,
    total_amount:     1400000,
    delivery_days:    14,
    status:           'submitted',
    notes:            'Includes 1-year onsite warranty',
    validity_date:    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    payment_terms:    'net30',
  }]).returning('*');

  const qId = quotations[0].id;

  await db('quotation_items').insert([{
    quotation_id: qId,
    rfq_item_id:  itemId,
    name:         'Laptop - Core i7, 16GB RAM, 512GB SSD',
    quantity:     20,
    unit_price:   59322,
    tax_percent:  18,
    total_price:  1400000,
  }]);

  console.log('✅ Quotation created');

  // ── Insert Approval ──
  const approvals = await db('approvals').insert([{
    quotation_id: qId,
    approver_id:  managerId,
    requested_by: officerId,
    status:       'pending',
    level:        1,
  }]).returning('*');

  const approvalId = approvals[0].id;

  console.log('✅ Approval created');

  // ── Activity Logs — only use valid user IDs ──
  await db('activity_logs').insert([
    {
      user_id:     officerId,
      action:      'Created RFQ',
      entity_type: 'rfq',
      entity_id:   rfqId,
      metadata:    JSON.stringify({ rfq_number: 'RFQ-2024-001' }),
    },
    {
      user_id:     officerId,
      action:      'Submitted Quotation',
      entity_type: 'quotation',
      entity_id:   qId,
      metadata:    JSON.stringify({ quotation_number: 'QT-2024-001' }),
    },
    {
      user_id:     officerId,
      action:      'Initiated Approval',
      entity_type: 'approval',
      entity_id:   approvalId,
      metadata:    JSON.stringify({}),
    },
  ]);

  console.log('✅ Activity logs created');

  // ── Notifications ──
  await db('notifications').insert([
    {
      user_id: managerId,
      title:   'Approval Required',
      message: 'A new quotation QT-2024-001 requires your approval.',
      type:    'warning',
      link:    `/approvals/${approvalId}`,
    },
    {
      user_id: officerId,
      title:   'Quotation Received',
      message: 'TechSupply Co. has submitted a quotation for RFQ-2024-001.',
      type:    'info',
      link:    `/rfqs/${rfqId}`,
    },
  ]);

  console.log('✅ Notifications created');

  console.log('\n🎉 Seed completed!\n');
  console.log('📋 Login Credentials:');
  console.log('  Admin:    admin@vendorbridge.com   / Admin@123');
  console.log('  Officer:  officer@vendorbridge.com / Officer@123');
  console.log('  Manager:  manager@vendorbridge.com / Manager@123');
  console.log('  Vendor:   vendor@vendorbridge.com  / Vendor@123');

  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
