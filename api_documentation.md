# REST API Documentation

This system uses a standard REST API Architecture with JSON payloads, status codes, and JWT Authentication.

**Base URL:** `http://localhost:5000/api`

**Headers Required for Protected Routes:**
`Authorization: Bearer <JWT_ACCESS_TOKEN>`

---

## 1. Authentication Module (`/auth`)

### 1.1 POST `/auth/login`
Authenticates user and returns JWT token containing role and username claims.
* **Payload:**
  ```json
  {
    "username": "admin",
    "password": "admin123"
  }
  ```
* **Response (200 OK):**
  ```json
  {
    "token": "eyJhbGciOi...",
    "user": {
      "id": 1,
      "username": "admin",
      "email": "admin@construction.com",
      "role": "Construction Admin",
      "role_id": 1,
      "is_active": true
    }
  }
  ```

### 1.2 GET `/auth/profile`
Fetches details of the currently authenticated session.
* **Response (200 OK):**
  ```json
  {
    "id": 1,
    "username": "admin",
    "email": "admin@construction.com",
    "role": "Construction Admin"
  }
  ```

---

## 2. Project Setup Module (`/projects`)

### 2.1 GET `/projects`
Retrieves all projects. Optional filter: `?status=Active`.
* **Response (200 OK):**
  ```json
  [
    {
      "id": 1,
      "name": "Skyline Residency Tower A",
      "client_name": "Skyline Infra Group",
      "location": "Whitefield, Bangalore",
      "start_date": "2026-01-15",
      "end_date": "2027-12-30",
      "budget": 25000000.0,
      "status": "Active",
      "manager_name": "manager"
    }
  ]
  ```

### 2.2 POST `/projects`
Creates a new construction project. (Admin & PM only)
* **Payload:**
  ```json
  {
    "name": "Commercial Plaza B",
    "client_name": "Naman Developers",
    "location": "Lonavala, Pune",
    "start_date": "2026-08-01",
    "budget": 12000000.0,
    "status": "Planning"
  }
  ```

---

## 3. Vendor & Supplier Module (`/suppliers`)

### 3.1 GET `/suppliers/compare`
Compares supplier rates and delivery metrics for a selected material.
* **Params:** `?material_id=1`
* **Response (200 OK):**
  ```json
  [
    {
      "supplier_id": 1,
      "supplier_name": "UltraTech Cement Dealer",
      "company_name": "UltraTech Build Ltd",
      "rating": 4.5,
      "rate": 420.0,
      "previous_rate": 410.0,
      "unit": "Bags",
      "delivery_accuracy_percent": 100,
      "total_orders": 2,
      "gst_number": "29AAAAA1111A1Z1"
    }
  ]
  ```

---

## 4. Purchase Order Module (`/purchase-orders`)

### 4.1 POST `/purchase-orders`
Generates a new multi-item purchase order. Runs automated budget checks.
* **Payload:**
  ```json
  {
    "project_id": 1,
    "supplier_id": 1,
    "delivery_date": "2026-07-20",
    "items": [
      {
        "material_id": 1,
        "quantity": 500,
        "unit_price": 420.0
      }
    ]
  }
  ```
* **Response (210 Created):**
  ```json
  {
    "id": 5,
    "po_number": "PO-2026-0005",
    "total_cost": 210000.0,
    "status": "Pending Approval",
    "budget_warning": "Warning: Total cost exceeds project budget."
  }
  ```

### 4.2 POST `/purchase-orders/<id>/approve`
Approves PO and automatically generates invoice payment shell. (Admin & PM only)

---

## 5. Daily Attendance & Labour Module (`/labour`)

### 5.1 POST `/labour/attendance`
Logs daily site attendance for construction workers. (Admin, Site Eng & Supervisor only)
* **Payload:**
  ```json
  {
    "project_id": 1,
    "date": "2026-06-16",
    "attendance": [
      { "labour_id": 1, "status": "Present", "overtime_hours": 2.0 },
      { "labour_id": 2, "status": "Absent", "overtime_hours": 0.0 }
    ]
  }
  ```

### 5.2 GET `/labour/wage-report`
Aggregates attendance logs to calculate worker payroll values.
* **Params:** `?start_date=2026-06-01&end_date=2026-06-30&project_id=1`
* **Response (200 OK):**
  ```json
  [
    {
      "labour_id": 1,
      "labour_name": "Raju Paswan",
      "trade": "Mason",
      "daily_wage": 600.0,
      "days_present": 20,
      "days_half": 1,
      "days_absent": 2,
      "total_overtime_hours": 10.0,
      "total_wage": 13050.0
    }
  ]
  ```

---

## 6. Dashboard Analytics Module (`/insights`)

### 6.1 GET `/insights/dashboard/admin`
Fetches operational summaries (projects status count, active PO counts, and warning checks).

### 6.2 GET `/insights/dashboard/project/<id>`
Fetches budget parameters, expense details, and milestone checklists for a single project location.

---

## 7. Reporting & Exports (`/reports`)

All endpoints return down-stream binary attachments:
* `GET /api/reports/suppliers/csv` -> CSV download list
* `GET /api/reports/suppliers/pdf` -> Styled PDF file
* `GET /api/reports/purchase-orders/pdf` -> Master purchase order PDF
* `GET /api/reports/payments/pdf` -> Invoices ledger summary PDF
* `GET /api/reports/projects/pdf` -> Projects budget overview PDF
