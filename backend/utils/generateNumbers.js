const db = require('../db/knex');

const pad = (n, width = 4) => String(n).padStart(width, '0');
const year = () => new Date().getFullYear();

// Use MAX on the number suffix to avoid duplicates on concurrent requests
async function generateRFQNumber() {
  const row = await db('rfqs').max('rfq_number as mx').first();
  const last = row?.mx ? parseInt(row.mx.split('-')[2]) : 0;
  return `RFQ-${year()}-${pad(last + 1)}`;
}

async function generateQuotationNumber() {
  const row = await db('quotations').max('quotation_number as mx').first();
  const last = row?.mx ? parseInt(row.mx.split('-')[2]) : 0;
  return `QT-${year()}-${pad(last + 1)}`;
}

async function generatePONumber() {
  const row = await db('purchase_orders').max('po_number as mx').first();
  const last = row?.mx ? parseInt(row.mx.split('-')[2]) : 0;
  return `PO-${year()}-${pad(last + 1)}`;
}

async function generateInvoiceNumber() {
  const row = await db('invoices').max('invoice_number as mx').first();
  const last = row?.mx ? parseInt(row.mx.split('-')[2]) : 0;
  return `INV-${year()}-${pad(last + 1)}`;
}

module.exports = { generateRFQNumber, generateQuotationNumber, generatePONumber, generateInvoiceNumber };
