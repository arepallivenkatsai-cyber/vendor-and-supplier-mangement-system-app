# Construction Industry Vendor & Supplier Management System

A production-ready, modular full-stack platform built to manage material rates, vendor contracts, project budgets, daily site labour attendance, invoice ledgers, CRM leads, and machinery schedules. 

## Technology Stack

* **Frontend:** React.js, HTML5, CSS3, JavaScript, Vite
* **Backend:** Python Flask, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-CORS
* **Database:** MySQL (Default) / SQLite (Fallback for easy local evaluation)

---

## Folder Structure

```
vendor management/
├── backend/
│   ├── app.py                  # Flask Entrypoint
│   ├── config.py               # Env configurations
│   ├── requirements.txt        # Backend dependencies
│   ├── database/
│   │   ├── connection.py       # DB connection and models initializer
│   │   ├── schema.sql          # Raw MySQL Schema
│   │   └── seed.sql            # Raw MySQL Seeding scripts
│   ├── middleware/
│   │   └── auth.py             # Role-based check decorator
│   ├── models/
│   │   └── models.py           # SQLAlchemy mapping schema
│   ├── routes/                 # Blueprint REST API controllers
│   └── services/               # PDF and AI rule engine layers
└── frontend/
    ├── src/
    │   ├── App.jsx             # React router
    │   ├── index.css           # Vanilla CSS custom variables design system
    │   ├── components/         # Shared layouts (Sidebar, Navbar)
    │   ├── context/            # Auth session and custom fetch hook
    │   └── pages/              # 12 specific modular page layouts
    ├── package.json
    └── vite.config.js
```

---

## Local Setup & Deployment Guide

### Prerequisites
* Python 3.8+ installed
* Node.js v16+ & npm installed
* MySQL server (Optional: system auto-creates a local SQLite DB if MySQL is absent)

### Step 1: Initialize Database (MySQL - Optional)
If you wish to use MySQL:
1. Create a MySQL database named `construction_vendor_db`.
2. Keep your username and password details ready.

### Step 2: Configure & Start Python Flask Backend
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows:
   venv\Scripts\activate
   # On macOS/Linux:
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Create a `.env` file in the `backend/` directory to configure connection parameters (optional, defaults to SQLite if left empty):
   ```ini
   SECRET_KEY=your-secret-key-1928374
   JWT_SECRET_KEY=jwt-secret-1827394
   # MySQL Connection string (remove '#' if using MySQL):
   # DATABASE_URL=mysql+pymysql://db_user:db_password@localhost/construction_vendor_db
   ```
5. Start the backend Flask server:
   ```bash
   python app.py
   ```
   *The script will automatically execute `schema.sql` and `seed.sql` to populate initial lookup roles, materials, mock projects, and default users.*
   *The server runs on: `http://localhost:5000`.*

### Step 3: Configure & Start React Frontend
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Launch Vite development server:
   ```bash
   npm run dev
   ```
   *The app runs on: `http://localhost:5173` (or the port shown in terminal).*

---

## Role-Based Credentials (Seeded Accounts)

Log in to the system (`http://localhost:5173/login`) with any of the following accounts:

| User role | Username | Password | Access Capabilities |
| :--- | :--- | :--- | :--- |
| **Construction Admin** | `admin` | `admin123` | Complete CRUD across all tabs, register users, approve POs. |
| **Project Manager** | `manager` | `manager123` | Oversees projects, creates milestones, logs POs, views alerts. |
| **Site Engineer** | `engineer` | `engineer123` | Logs delivery challans, checks equipment status, views schedules. |
| **Procurement Staff** | `procurement` | `procure123` | Manages suppliers list, rate schedules, generates POs. |
| **Accounts Staff** | `accounts` | `account123` | Logs expenses, approves/releases payment invoices, views metrics. |
| **Labour Supervisor** | `supervisor` | `super123` | Logs daily labour attendance sheets and trades checklist. |
| **Supplier (Demo)** | `supplier` | `supplier123` | View purchase orders dispatched to them, check delivery challans. |

*Additional roles (Owner, Contractor) are seeded with Read-Only dashboard profiles.*
