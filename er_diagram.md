# Database Design & Entity Relationship Diagram (ERD)

The system uses a Normalized Relational Database Schema to ensure data consistency, eliminate redundancies, and enforce relational integrity using MySQL foreign key constraints.

## Database Normalization
* **1NF:** Every table contains atomic values; no repeating groups.
* **2NF:** All tables are in 1NF, and all non-key attributes are fully functional and dependent on the primary key.
* **3NF:** All tables are in 2NF, and no transitive dependencies exist. For example, `material_rates` refers to `materials` and `suppliers` keys, decoupling rate listings from vendor contacts.

---

## Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    roles ||--o{ users : "has"
    users ||--o{ projects : "manages"
    users ||--o{ purchase_orders : "creates/approves"
    users ||--o{ deliveries : "receives"
    users ||--o{ labour : "supervises"
    users ||--o{ client_enquiries : "assigns_to"
    users ||--o{ notifications : "receives"
    users ||--o{ audit_logs : "records_actions"

    projects ||--o{ purchase_orders : "contains"
    projects ||--o{ expenses : "logs"
    projects ||--o{ milestones : "schedules"
    projects ||--o{ attendance : "logs_attendance_on_site"
    projects ||--o{ equipment : "allocates"

    suppliers ||--o{ material_rates : "quotes"
    suppliers ||--o{ purchase_orders : "fulfills"
    suppliers ||--o{ payments : "bills"

    materials ||--o{ material_rates : "has_rate"
    materials ||--o{ purchase_order_items : "listed_in"
    materials ||--o{ deliveries : "tracked_in"

    purchase_orders ||--o{ purchase_order_items : "contains"
    purchase_orders ||--o{ payments : "bills_for"
    purchase_orders ||--o{ deliveries : "ships_for"

    labour ||--o{ attendance : "marks"

    roles {
        int id PK
        string name
        string description
    }
    
    users {
        int id PK
        string username
        string email
        string password_hash
        int role_id FK
        boolean is_active
    }
    
    projects {
        int id PK
        string name
        string client_name
        string location
        date start_date
        date end_date
        decimal budget
        string status
        int assigned_staff_id FK
    }
    
    suppliers {
        int id PK
        string name
        string company_name
        string phone
        string email
        text address
        string gst_number
        string material_categories
        decimal rating
        string status
    }
    
    materials {
        int id PK
        string name
        string category
        string unit
        text description
    }
    
    material_rates {
        int id PK
        int material_id FK
        int supplier_id FK
        decimal current_rate
        decimal previous_rate
        date effective_date
    }
    
    purchase_orders {
        int id PK
        string po_number
        int project_id FK
        int supplier_id FK
        decimal total_cost
        string status
        date delivery_date
        int created_by_id FK
        int approved_by_id FK
    }
    
    purchase_order_items {
        int id PK
        int purchase_order_id FK
        int material_id FK
        decimal quantity
        decimal unit_price
        decimal total_cost
    }
    
    payments {
        int id PK
        string invoice_number
        int purchase_order_id FK
        int supplier_id FK
        decimal amount
        date due_date
        date paid_date
        string payment_mode
        string status
    }
    
    deliveries {
        int id PK
        string delivery_id
        int purchase_order_id FK
        int material_id FK
        decimal quantity
        date delivery_date
        int received_by_id FK
        string status
    }
    
    labour {
        int id PK
        string name
        decimal daily_wage
        decimal overtime_rate
        int supervisor_id FK
        string trade
        string status
    }
    
    attendance {
        int id PK
        int labour_id FK
        date date
        string status
        decimal overtime_hours
        int project_id FK
    }
    
    expenses {
        int id PK
        int project_id FK
        string category
        decimal amount
        date date
        text description
        int recorded_by_id FK
    }
    
    client_enquiries {
        int id PK
        string client_name
        string phone
        string email
        string enquiry_type
        text message
        string status
        date follow_up_date
        int assigned_to_id FK
    }
    
    milestones {
        int id PK
        int project_id FK
        string milestone_name
        decimal amount
        date due_date
        string status
    }
    
    equipment {
        int id PK
        string name
        string model
        string serial_number
        int project_id FK
        date service_date
        string repair_status
        decimal usage_hours
    }
    
    notifications {
        int id PK
        int user_id FK
        string title
        text message
        string status
    }
    
    audit_logs {
        int id PK
        int user_id FK
        string action
        string table_name
        int record_id
        text details
    }
```
