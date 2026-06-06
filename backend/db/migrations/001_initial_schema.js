/**
 * VendorBridge - Full Database Schema Migration
 */
exports.up = async function (knex) {
  // USERS
  await knex.schema.createTable('users', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name').notNullable();
    t.string('email').unique().notNullable();
    t.string('password').notNullable();
    t.enum('role', ['admin', 'procurement_officer', 'manager', 'vendor']).defaultTo('procurement_officer');
    t.string('phone');
    t.string('department');
    t.boolean('is_active').defaultTo(true);
    t.string('reset_token');
    t.timestamp('reset_token_expires');
    t.timestamps(true, true);
  });

  // VENDORS
  await knex.schema.createTable('vendors', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('name').notNullable();
    t.string('email').notNullable();
    t.string('phone');
    t.string('company_name');
    t.string('gst_number');
    t.string('pan_number');
    t.string('category');
    t.text('address');
    t.string('city');
    t.string('state');
    t.string('pincode');
    t.string('country').defaultTo('India');
    t.string('website');
    t.string('contact_person');
    t.enum('status', ['active', 'inactive', 'blacklisted', 'pending']).defaultTo('pending');
    t.float('rating').defaultTo(0);
    t.integer('total_orders').defaultTo(0);
    t.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });

  // RFQs
  await knex.schema.createTable('rfqs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('rfq_number').unique().notNullable();
    t.string('title').notNullable();
    t.text('description');
    t.enum('status', ['draft', 'open', 'closed', 'cancelled']).defaultTo('draft');
    t.timestamp('deadline');
    t.string('department');
    t.text('notes');
    t.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });

  // RFQ ITEMS
  await knex.schema.createTable('rfq_items', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('rfq_id').references('id').inTable('rfqs').onDelete('CASCADE').notNullable();
    t.string('name').notNullable();
    t.text('description');
    t.integer('quantity').notNullable();
    t.string('unit');
    t.string('specifications');
    t.timestamps(true, true);
  });

  // RFQ VENDORS (many-to-many)
  await knex.schema.createTable('rfq_vendors', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('rfq_id').references('id').inTable('rfqs').onDelete('CASCADE');
    t.uuid('vendor_id').references('id').inTable('vendors').onDelete('CASCADE');
    t.enum('status', ['invited', 'viewed', 'submitted', 'declined']).defaultTo('invited');
    t.timestamps(true, true);
  });

  // RFQ ATTACHMENTS
  await knex.schema.createTable('rfq_attachments', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('rfq_id').references('id').inTable('rfqs').onDelete('CASCADE');
    t.string('filename');
    t.string('original_name');
    t.string('mime_type');
    t.integer('size');
    t.timestamps(true, true);
  });

  // QUOTATIONS
  await knex.schema.createTable('quotations', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('quotation_number').unique().notNullable();
    t.uuid('rfq_id').references('id').inTable('rfqs').onDelete('CASCADE');
    t.uuid('vendor_id').references('id').inTable('vendors').onDelete('CASCADE');
    t.decimal('total_amount', 14, 2).defaultTo(0);
    t.integer('delivery_days');
    t.text('notes');
    t.enum('status', ['draft', 'submitted', 'shortlisted', 'rejected', 'approved']).defaultTo('draft');
    t.date('validity_date');
    t.enum('payment_terms', ['immediate', 'net15', 'net30', 'net60', 'advance']).defaultTo('net30');
    t.timestamps(true, true);
  });

  // QUOTATION ITEMS
  await knex.schema.createTable('quotation_items', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('quotation_id').references('id').inTable('quotations').onDelete('CASCADE');
    t.uuid('rfq_item_id').references('id').inTable('rfq_items').onDelete('SET NULL');
    t.string('name').notNullable();
    t.integer('quantity');
    t.decimal('unit_price', 14, 2);
    t.decimal('tax_percent', 5, 2).defaultTo(18);
    t.decimal('total_price', 14, 2);
    t.timestamps(true, true);
  });

  // APPROVALS
  await knex.schema.createTable('approvals', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('quotation_id').references('id').inTable('quotations').onDelete('CASCADE');
    t.uuid('approver_id').references('id').inTable('users').onDelete('SET NULL');
    t.uuid('requested_by').references('id').inTable('users').onDelete('SET NULL');
    t.enum('status', ['pending', 'approved', 'rejected']).defaultTo('pending');
    t.text('remarks');
    t.integer('level').defaultTo(1);
    t.timestamp('actioned_at');
    t.timestamps(true, true);
  });

  // PURCHASE ORDERS
  await knex.schema.createTable('purchase_orders', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('po_number').unique().notNullable();
    t.uuid('quotation_id').references('id').inTable('quotations').onDelete('SET NULL');
    t.uuid('vendor_id').references('id').inTable('vendors').onDelete('SET NULL');
    t.uuid('rfq_id').references('id').inTable('rfqs').onDelete('SET NULL');
    t.decimal('subtotal', 14, 2).defaultTo(0);
    t.decimal('tax_amount', 14, 2).defaultTo(0);
    t.decimal('total_amount', 14, 2).defaultTo(0);
    t.enum('status', ['draft', 'sent', 'acknowledged', 'delivered', 'cancelled']).defaultTo('draft');
    t.date('expected_delivery');
    t.text('terms_conditions');
    t.text('delivery_address');
    t.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });

  // INVOICES
  await knex.schema.createTable('invoices', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.string('invoice_number').unique().notNullable();
    t.uuid('purchase_order_id').references('id').inTable('purchase_orders').onDelete('SET NULL');
    t.uuid('vendor_id').references('id').inTable('vendors').onDelete('SET NULL');
    t.decimal('subtotal', 14, 2).defaultTo(0);
    t.decimal('tax_amount', 14, 2).defaultTo(0);
    t.decimal('total_amount', 14, 2).defaultTo(0);
    t.date('invoice_date');
    t.date('due_date');
    t.enum('status', ['draft', 'sent', 'paid', 'overdue', 'cancelled']).defaultTo('draft');
    t.string('payment_terms');
    t.text('notes');
    t.uuid('created_by').references('id').inTable('users').onDelete('SET NULL');
    t.timestamps(true, true);
  });

  // ACTIVITY LOGS
  await knex.schema.createTable('activity_logs', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').references('id').inTable('users').onDelete('SET NULL');
    t.string('action').notNullable();
    t.string('entity_type');
    t.uuid('entity_id');
    t.jsonb('metadata');
    t.string('ip_address');
    t.timestamps(true, true);
  });

  // NOTIFICATIONS
  await knex.schema.createTable('notifications', (t) => {
    t.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    t.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    t.string('title').notNullable();
    t.text('message');
    t.string('type').defaultTo('info');
    t.string('link');
    t.boolean('is_read').defaultTo(false);
    t.timestamps(true, true);
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('notifications');
  await knex.schema.dropTableIfExists('activity_logs');
  await knex.schema.dropTableIfExists('invoices');
  await knex.schema.dropTableIfExists('purchase_orders');
  await knex.schema.dropTableIfExists('approvals');
  await knex.schema.dropTableIfExists('quotation_items');
  await knex.schema.dropTableIfExists('quotations');
  await knex.schema.dropTableIfExists('rfq_attachments');
  await knex.schema.dropTableIfExists('rfq_vendors');
  await knex.schema.dropTableIfExists('rfq_items');
  await knex.schema.dropTableIfExists('rfqs');
  await knex.schema.dropTableIfExists('vendors');
  await knex.schema.dropTableIfExists('users');
};
