const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendEmail = async ({ to, subject, html, attachments = [] }) => {
  const mailOptions = {
    from: process.env.SMTP_FROM || 'VendorBridge <noreply@vendorbridge.com>',
    to,
    subject,
    html,
    attachments,
  };
  return transporter.sendMail(mailOptions);
};

const invoiceEmailTemplate = (invoice, vendor) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <div style="background: #1565C0; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
      <h1 style="margin: 0;">VendorBridge</h1>
      <p style="margin: 5px 0 0;">Procurement & Vendor Management ERP</p>
    </div>
    <div style="padding: 30px; border: 1px solid #e0e0e0; border-top: none;">
      <h2>Invoice ${invoice.invoice_number}</h2>
      <p>Dear ${vendor.name},</p>
      <p>Please find attached your invoice for the recent purchase order.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr style="background: #f5f5f5;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Invoice No.</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${invoice.invoice_number}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Date</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${new Date(invoice.invoice_date).toLocaleDateString()}</td>
        </tr>
        <tr style="background: #f5f5f5;">
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Total Amount</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">₹${Number(invoice.total_amount).toLocaleString()}</td>
        </tr>
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd;"><strong>Due Date</strong></td>
          <td style="padding: 10px; border: 1px solid #ddd;">${new Date(invoice.due_date).toLocaleDateString()}</td>
        </tr>
      </table>
      <p>For any queries, please contact our procurement team.</p>
      <p>Best regards,<br><strong>VendorBridge Procurement Team</strong></p>
    </div>
    <div style="background: #f5f5f5; padding: 15px; text-align: center; border-radius: 0 0 8px 8px; font-size: 12px; color: #666;">
      This is an automated email from VendorBridge ERP System.
    </div>
  </div>
`;

module.exports = { sendEmail, invoiceEmailTemplate };
