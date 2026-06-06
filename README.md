# VendorBridge ERP Platform

> Procurement & Vendor Management ERP — Hackathon Submission

---

## 🚀 Overview

VendorBridge is a full-stack ERP platform designed to digitize and streamline procurement operations for organizations. It provides a centralized system for managing vendors, RFQs, quotations, approvals, purchase orders, and invoice generation.

---

## 🏗️ Architecture

```
vendorbridge/
├── frontend/          # React + Vite + MUI
│   ├── src/
│   │   ├── context/   # Auth context (JWT)
│   │   ├── layouts/   # Main + Auth layouts
│   │   ├── pages/     # 10+ feature pages
│   │   ├── components/ # Reusable components
│   │   └── services/  # Axios API + Socket.IO
├── backend/           # Node.js + Express
│   ├── routes/        # RESTful API routes
│   ├── middleware/    # Auth + Logger
│   ├── utils/         # PDF, Email, Number generators
│   └── db/            # Knex ORM + Migrations + Seed
└── docker-compose.yml # Full containerized deployment
```

---

## 📋 Features

| Module | Features |
|--------|----------|
| **Auth** | Login, Register, Forgot Password, JWT, Role-based access |
| **Dashboard** | Stats cards, Analytics charts, Recent POs & Invoices |
| **Vendor Mgmt** | CRUD, GST/PAN, Categories, Search, Rating, Status |
| **RFQ** | Create, Attach files, Assign vendors, Deadline |
| **Quotations** | Submit, Edit, View, Compare side-by-side |
| **Approvals** | Approve/Reject, Remarks, Timeline, Notifications |
| **Purchase Orders** | Auto-generate from approved quotation, Status tracking |
| **Invoices** | Generate from PO, Download PDF, Print, Send Email |
| **Activity Logs** | Audit trail with filters by entity type |
| **Reports** | Vendor performance, Spending trends, Export CSV |
| **Notifications** | Real-time via Socket.IO, Bell icon, Unread count |

---

## 👥 User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Full access — Users, Vendors, Analytics |
| **Procurement Officer** | Create RFQs, Compare Quotes, Generate PO/Invoice |
| **Manager / Approver** | Approve or Reject procurement requests |
| **Vendor** | Submit Quotations, Track RFQ status |

---

## 🔐 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@vendorbridge.com | Admin@123 |
| Procurement Officer | officer@vendorbridge.com | Officer@123 |
| Manager | manager@vendorbridge.com | Manager@123 |
| Vendor | vendor@vendorbridge.com | Vendor@123 |

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### 1. Clone & Setup

```bash
# Setup Backend
cd backend
cp .env.example .env
# Edit .env with your DB credentials
npm install
node db/migrate.js     # Run migrations
node db/seed.js        # Seed demo data
npm run dev            # Start API on :5000

# Setup Frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev            # Start React on :3000
```

### 2. Docker (Recommended)

```bash
cd vendorbridge
docker-compose up -d
# Visit http://localhost:3000
```

---

## 🗄️ Database Schema

| Table | Description |
|-------|-------------|
| `users` | Platform users with roles |
| `vendors` | Registered vendors with GST/PAN |
| `rfqs` | Request for Quotations |
| `rfq_items` | Items/products in each RFQ |
| `rfq_vendors` | Many-to-many: RFQ ↔ Vendors invited |
| `rfq_attachments` | File uploads per RFQ |
| `quotations` | Vendor-submitted quotations |
| `quotation_items` | Line items with pricing |
| `approvals` | Approval workflow records |
| `purchase_orders` | Generated from approved quotations |
| `invoices` | Linked to POs, downloadable as PDF |
| `activity_logs` | Full audit trail |
| `notifications` | Real-time user notifications |

---

## 📡 API Endpoints

```
POST   /api/auth/login              - Login
POST   /api/auth/register           - Register
GET    /api/auth/me                 - Current user

GET    /api/vendors                 - List vendors (with search/filter)
POST   /api/vendors                 - Create vendor
GET    /api/vendors/:id             - Vendor detail
PUT    /api/vendors/:id             - Update vendor

GET    /api/rfqs                    - List RFQs
POST   /api/rfqs                    - Create RFQ (with file upload)
GET    /api/rfqs/:id                - RFQ detail
GET    /api/rfqs/:id/compare        - Compare quotations

GET    /api/quotations              - List quotations
POST   /api/quotations              - Submit quotation
PUT    /api/quotations/:id/shortlist - Shortlist & trigger approval

GET    /api/approvals               - List approvals
PUT    /api/approvals/:id/action    - Approve or Reject

POST   /api/purchase-orders         - Generate PO from quotation
GET    /api/purchase-orders/:id     - PO detail

POST   /api/invoices                - Generate invoice from PO
GET    /api/invoices/:id/pdf        - Download invoice as PDF
POST   /api/invoices/:id/send-email - Send invoice via email

GET    /api/reports/dashboard-stats - Dashboard analytics
GET    /api/reports/vendor-performance - Vendor analytics
GET    /api/reports/export?type=... - Export CSV

GET    /api/notifications           - User notifications
PUT    /api/notifications/read-all  - Mark all as read
GET    /api/logs                    - Audit logs (admin/manager)
```

---

## 🛠️ Tech Stack

### Frontend
- **React 18** + **Vite**
- **Material-UI (MUI)** — Component library
- **React Router v6** — Navigation
- **Recharts** — Analytics charts
- **Axios** — HTTP client
- **Socket.IO Client** — Real-time notifications
- **React Hot Toast** — Notifications

### Backend
- **Node.js** + **Express**
- **Knex.js** — SQL query builder & migrations
- **PostgreSQL** — Primary database
- **JWT** — Authentication tokens
- **bcryptjs** — Password hashing
- **Multer** — File uploads
- **PDFKit** — Invoice PDF generation
- **Nodemailer** — Email sending
- **Socket.IO** — Real-time WebSocket

---

## 📦 Deployment Options

### Vercel (Frontend)
```bash
cd frontend && npm run build
# Deploy dist/ to Vercel
```

### Railway / Render (Backend)
- Point to `/backend` folder
- Set environment variables from `.env.example`

### AWS / Supabase (Database)
- Use managed PostgreSQL
- Update `DB_*` env vars

---

## 📁 Workflow

```
1. Procurement Officer creates RFQ
       ↓
2. Vendors are invited (email notification)
       ↓
3. Vendors submit quotations with pricing
       ↓
4. Procurement team compares quotations side-by-side
       ↓
5. Best quotation is shortlisted → Approval request created
       ↓
6. Manager approves or rejects (with remarks)
       ↓
7. Approved → Purchase Order auto-generated
       ↓
8. Invoice generated from PO → PDF download / Email
       ↓
9. All activities tracked in audit logs
```

---

*Built for VendorBridge Hackathon — Procurement & Vendor Management ERP*
