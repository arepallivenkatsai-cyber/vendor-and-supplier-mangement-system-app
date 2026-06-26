-- MySQL Schema for Vendor & Supplier Management System

CREATE DATABASE IF NOT EXISTS construction_vendor_db;
USE construction_vendor_db;

-- 1. Roles Table
CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255) NULL
);

-- 2. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role_id INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT
);

-- 3. Projects Table
CREATE TABLE IF NOT EXISTS projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    client_name VARCHAR(150) NOT NULL,
    location VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    budget DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'Planning', -- Planning, Active, Completed, Archived
    assigned_staff_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_staff_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 4. Suppliers Table
CREATE TABLE IF NOT EXISTS suppliers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    company_name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(100) NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    address TEXT NULL,
    gst_number VARCHAR(15) NULL,
    material_categories VARCHAR(255) NULL, -- comma separated categories e.g. "Cement, Steel, Aggregates"
    rating DECIMAL(3, 2) DEFAULT 5.00,
    status VARCHAR(50) DEFAULT 'Active', -- Active, Inactive
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Materials Table
CREATE TABLE IF NOT EXISTS materials (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    category VARCHAR(100) NOT NULL, -- e.g. Cement, Steel, Electrical, Plumbing
    unit VARCHAR(50) NOT NULL, -- e.g. Bags, Tons, Meters, Nos
    description TEXT NULL
);

-- 6. Material Rates Table
CREATE TABLE IF NOT EXISTS material_rates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    material_id INT NOT NULL,
    supplier_id INT NOT NULL,
    current_rate DECIMAL(12, 2) NOT NULL,
    previous_rate DECIMAL(12, 2) DEFAULT 0.00,
    effective_date DATE NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE,
    UNIQUE KEY uq_material_supplier (material_id, supplier_id)
);

-- 7. Purchase Orders Table
CREATE TABLE IF NOT EXISTS purchase_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    po_number VARCHAR(50) NOT NULL UNIQUE,
    project_id INT NOT NULL,
    supplier_id INT NOT NULL,
    total_cost DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'Draft', -- Draft, Pending Approval, Approved, Cancelled, Completed
    delivery_date DATE NOT NULL,
    created_by_id INT NULL,
    approved_by_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE RESTRICT,
    FOREIGN KEY (created_by_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (approved_by_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 8. Purchase Order Items Table
CREATE TABLE IF NOT EXISTS purchase_order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    purchase_order_id INT NOT NULL,
    material_id INT NOT NULL,
    quantity DECIMAL(12, 2) NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    total_cost DECIMAL(15, 2) NOT NULL,
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE RESTRICT
);

-- 9. Payments Table
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(100) NOT NULL UNIQUE,
    purchase_order_id INT NULL,
    supplier_id INT NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    due_date DATE NOT NULL,
    paid_date DATE NULL,
    payment_mode VARCHAR(50) NULL, -- Bank Transfer, Cash, Cheque, UPI
    status VARCHAR(50) NOT NULL DEFAULT 'Pending', -- Pending, Paid, Overdue
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE SET NULL,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE RESTRICT
);

-- 10. Deliveries Table
CREATE TABLE IF NOT EXISTS deliveries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    delivery_id VARCHAR(50) NOT NULL UNIQUE, -- Challan Number / Tracking ID
    purchase_order_id INT NOT NULL,
    material_id INT NOT NULL,
    quantity DECIMAL(12, 2) NOT NULL,
    delivery_date DATE NOT NULL,
    received_by_id INT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending', -- Pending, Delivered, Delayed, Cancelled
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (purchase_order_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE RESTRICT,
    FOREIGN KEY (received_by_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 11. Labour Table
CREATE TABLE IF NOT EXISTS labour (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    daily_wage DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    overtime_rate DECIMAL(10, 2) NOT NULL DEFAULT 0.00, -- per hour
    supervisor_id INT NULL,
    trade VARCHAR(100) NOT NULL, -- e.g. Mason, Helper, Electrician, Plumber, Carpenter
    status VARCHAR(50) NOT NULL DEFAULT 'Active', -- Active, Inactive
    FOREIGN KEY (supervisor_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 12. Attendance Table
CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    labour_id INT NOT NULL,
    date DATE NOT NULL,
    status VARCHAR(50) NOT NULL, -- Present, Absent, Half Day
    overtime_hours DECIMAL(4, 2) DEFAULT 0.00,
    project_id INT NOT NULL,
    FOREIGN KEY (labour_id) REFERENCES labour(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    UNIQUE KEY uq_labour_date (labour_id, date)
);

-- 13. Expenses Table
CREATE TABLE IF NOT EXISTS expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    category VARCHAR(100) NOT NULL, -- e.g. Materials, Fuel, Labour, Permits, Utilities, Miscellaneous
    amount DECIMAL(15, 2) NOT NULL,
    date DATE NOT NULL,
    description TEXT NULL,
    recorded_by_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (recorded_by_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 14. Client CRM Enquiry Table
CREATE TABLE IF NOT EXISTS client_enquiries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    client_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(100) NULL,
    enquiry_type VARCHAR(100) NOT NULL, -- Commercial, Residential, Renovation, Consultation
    message TEXT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'New', -- New, Contacted, Converted, Lost
    follow_up_date DATE NULL,
    assigned_to_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_to_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 15. Milestone Payments Table
CREATE TABLE IF NOT EXISTS milestones (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    milestone_name VARCHAR(150) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    due_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending', -- Pending, Invoiced, Paid, Overdue
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 16. Equipment Table
CREATE TABLE IF NOT EXISTS equipment (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    model VARCHAR(100) NULL,
    serial_number VARCHAR(100) NULL UNIQUE,
    project_id INT NULL, -- Current active location / site allocation
    service_date DATE NULL, -- Next due maintenance service date
    repair_status VARCHAR(50) NOT NULL DEFAULT 'Available', -- Available, Under Maintenance, Repairing, Broken
    usage_hours DECIMAL(10, 2) DEFAULT 0.00,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);

-- 17. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'unread', -- unread, read
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 18. Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(255) NOT NULL,
    table_name VARCHAR(100) NULL,
    record_id INT NULL,
    details TEXT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Indexes for performance optimization
CREATE INDEX idx_user_role ON users(role_id);
CREATE INDEX idx_project_status ON projects(status);
CREATE INDEX idx_po_status ON purchase_orders(status);
CREATE INDEX idx_payment_status ON payments(status);
CREATE INDEX idx_delivery_status ON deliveries(status);
CREATE INDEX idx_attendance_date ON attendance(date);
CREATE INDEX idx_expenses_category ON expenses(category);
CREATE INDEX idx_milestone_status ON milestones(status);
CREATE INDEX idx_notifications_unread ON notifications(user_id, status);
