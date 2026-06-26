-- Seed Data for Vendor & Supplier Management System

-- Insert Roles
INSERT INTO roles (id, name, description) VALUES
(1, 'Construction Admin', 'Full system access and configurations'),
(2, 'Project Manager', 'Oversees projects, budgets, and milestones'),
(3, 'Site Engineer', 'Manages site attendance, deliveries, and equipment logs'),
(4, 'Procurement Staff', 'Manages supplier list, rates, and purchase orders'),
(5, 'Accounts Staff', 'Manages invoices, payments, and expenses'),
(6, 'Owner', 'Read-only view of dashboards and insights'),
(7, 'Supplier', 'Views POs, submits delivery challans, and edits company info'),
(8, 'Contractor', 'Manages contractor-specific site instructions'),
(9, 'Labour Supervisor', 'Logs daily labour attendance and trade work details');

-- Insert Materials
INSERT INTO materials (id, name, category, unit, description) VALUES
(1, 'OPC 53 Grade Cement', 'Cement', 'Bags', 'Standard construction cement'),
(2, 'TMT Steel Rebars Fe 550', 'Steel', 'Tons', 'High strength reinforcement steel rebars'),
(3, 'Coarse Sand (10mm)', 'Aggregates', 'Brass', 'Clean coarse sand for concrete works'),
(4, 'Aggregates (20mm)', 'Aggregates', 'Brass', 'Crushed blue metal aggregates'),
(5, 'Red Clay Bricks', 'Masonry', 'Nos', 'First class burnt clay bricks'),
(6, 'PVC Conduit Pipes 20mm', 'Electrical', 'Meters', 'Heavy duty PVC conduit pipes'),
(7, 'Copper Wire 1.5 sq mm', 'Electrical', 'Coils', 'FR PVC insulated copper wire'),
(8, 'PPR Pipes 25mm', 'Plumbing', 'Meters', 'PPR hot & cold water pipes');

-- Insert Suppliers
INSERT INTO suppliers (id, name, company_name, contact_person, phone, email, address, gst_number, rating, status, material_categories) VALUES
(1, 'UltraTech Cement Dealer', 'UltraTech Build Ltd', 'Ramesh Kumar', '9876543210', 'ultratech@example.com', 'Plot 45, Industrial Area, Bangalore', '29AAAAA1111A1Z1', 4.5, 'Active', 'Cement'),
(2, 'Tata Steel Distributor', 'Tata Steel Ltd', 'Amit Singh', '9876543211', 'tata.steel@example.com', 'Tata Steel Yard, Mumbai', '27BBBBB2222B1Z2', 4.8, 'Active', 'Steel'),
(3, 'Siddharth Aggregates & Sand', 'Siddharth Mines', 'Siddharth Jain', '9876543212', 'siddharth@example.com', 'Stone Quarry Road, Pune', '27CCCCC3333C1Z3', 3.9, 'Active', 'Aggregates'),
(4, 'BuildFast Bricks & Masonry', 'BuildFast Materials', 'Vijay Mistry', '9876543213', 'buildfast@example.com', 'Brick Kiln Area, Gujarat', '24DDDDD4444D1Z4', 4.2, 'Active', 'Masonry'),
(5, 'Havells Electricals Distributor', 'Havells India Ltd', 'Sanjay Gupta', '9876543214', 'havells@example.com', 'Pritampura, New Delhi', '07EEEEE5555E1Z5', 4.6, 'Active', 'Electrical,Plumbing');

-- Insert Material Rates (Sample rates)
INSERT INTO material_rates (id, material_id, supplier_id, current_rate, previous_rate, effective_date) VALUES
(1, 1, 1, 420.00, 410.00, '2026-06-01'),
(2, 2, 2, 65000.00, 66000.00, '2026-06-01'),
(3, 3, 3, 4500.00, 4300.00, '2026-06-01'),
(4, 4, 3, 3800.00, 3800.00, '2026-06-01'),
(5, 5, 4, 7.50, 7.20, '2026-06-01'),
(6, 6, 5, 45.00, 48.00, '2026-06-01'),
(7, 7, 5, 1200.00, 1150.00, '2026-06-01'),
(8, 8, 5, 85.00, 85.00, '2026-06-01');

-- Insert Projects (Initial dummy projects)
INSERT INTO projects (id, name, client_name, location, start_date, end_date, budget, status) VALUES
(1, 'Skyline Residency Tower A', 'Skyline Infra Group', 'Whitefield, Bangalore', '2026-01-15', '2027-12-30', 25000000.00, 'Active'),
(2, 'Metro Station Plaza', 'City Metro Rail Corp', 'Kalyan Nagar, Mumbai', '2025-10-01', '2026-10-15', 50000000.00, 'Active'),
(3, 'Imperial Villas', 'Naman Devs Ltd', 'Lonavala, Pune', '2026-03-01', '2027-06-15', 18000000.00, 'Active'),
(4, 'Prestige Business Hub', 'Prestige Group Ltd', 'Gachibowli, Hyderabad', '2026-07-01', '2028-06-01', 85000000.00, 'Planning');

-- Insert Milestones for projects
INSERT INTO milestones (id, project_id, milestone_name, amount, due_date, status) VALUES
(1, 1, 'Excavation & Foundation', 5000000.00, '2026-03-15', 'Paid'),
(2, 1, 'Plinth & Column Casting', 6000000.00, '2026-07-30', 'Pending'),
(3, 1, 'Slab Casting (First 3 Floors)', 7000000.00, '2026-12-15', 'Pending'),
(4, 2, 'Site Mobilization & Survey', 2500000.00, '2025-11-01', 'Paid'),
(5, 2, 'Piling & Substructure', 15000000.00, '2026-04-15', 'Paid'),
(6, 2, 'Superstructure Pier Construction', 20000000.00, '2026-08-30', 'Pending');

-- Insert Equipment
INSERT INTO equipment (id, name, model, serial_number, project_id, service_date, repair_status, usage_hours) VALUES
(1, 'CAT Excavator 320D', 'Caterpillar 320D', 'CAT0320D102938', 1, '2026-07-10', 'Available', 1240.5),
(2, 'Schwing Stetter Concrete Pump', 'SP1400', 'SSSP140003920', 1, '2026-06-25', 'Available', 480.0),
(3, 'Potain Tower Crane MC85', 'MC85B', 'POTAINMC859082', 2, '2026-08-15', 'Available', 2150.2),
(4, 'JCB Backhoe Loader 3DX', 'JCB 3DX Super', 'JCB3DX92837472', 3, '2026-06-05', 'Under Maintenance', 3450.0);

-- Insert Labour Trades & Basic Labour
INSERT INTO labour (id, name, daily_wage, overtime_rate, supervisor_id, trade, status) VALUES
(1, 'Raju Paswan', 600.00, 75.00, NULL, 'Mason', 'Active'),
(2, 'Manoj Yadav', 450.00, 50.00, NULL, 'Helper', 'Active'),
(3, 'Vikram Rathore', 700.00, 85.00, NULL, 'Bar Bender', 'Active'),
(4, 'Sunil Sharma', 750.00, 95.00, NULL, 'Carpenter', 'Active'),
(5, 'Deepak Kumar', 700.00, 85.00, NULL, 'Electrician', 'Active'),
(6, 'Ramesh Solanki', 600.00, 75.00, NULL, 'Plumber', 'Active');

-- Insert Client Enquiries
INSERT INTO client_enquiries (id, client_name, phone, email, enquiry_type, message, status, follow_up_date) VALUES
(1, 'Rajesh Wadhwa', '9911223344', 'rajesh@example.com', 'Commercial', 'Requesting quote for 5-storey office complex structure.', 'Contacted', '2026-06-20'),
(2, 'Neha Sen', '9922334455', 'neha@example.com', 'Residential', 'Looking for renovation services for 3BHK villa in Lonavala.', 'New', '2026-06-18'),
(3, 'Karan Johar', '9933445566', 'karan@example.com', 'Consultation', 'Need soil testing and structural design consultancy.', 'Converted', NULL);
