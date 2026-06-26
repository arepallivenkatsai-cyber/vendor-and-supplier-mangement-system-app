# Demo Video Script: BuildFlow Operations Portal

This script maps out a 5-minute video demonstration showcasing the capabilities of the Construction Vendor & Supplier Management System.

---

## Part 1: Introduction (Time: 0:00 - 0:45)

* **Visual:**
  Show the landing Login page (`http://localhost:5173/login`). Highlight the dark corporate glassmorphism theme, the default credentials table, and the logo badge.
* **Audio Voiceover:**
  "Hello everyone! Today we are showcasing BuildFlow, an enterprise Vendor, Supplier, and Site Operations Management platform designed specifically for the Construction Industry. The platform eliminates coordination gaps caused by messy spreadsheets and endless WhatsApp threads by introducing a single secure relational ledger. Let's start by logging in."

---

## Part 2: Role-Based Dashboards & Sidebar Adaptations (Time: 0:45 - 1:45)

* **Visual:**
  1. Log in as **Admin** (`admin / admin123`). Show the Admin Dashboard, stat counters (Active Projects, Suppliers, Delayed Deliveries), and the Project status bar chart. Point out that the sidebar displays all 12 modules.
  2. Log out and log back in as a **Labour Supervisor** (`supervisor / super123`). Show that the sidebar now collapses to show *only* the Dashboard and the Labour & Attendance module.
* **Audio Voiceover:**
  "BuildFlow enforces strict Role-Based Access Control on both the backend APIs and frontend UI. When logged in as the Construction Admin, we gain full system overview access, showing projects overview grids and operational graphs. However, when we switch context and log in as a Labour Supervisor, the interface adapts dynamically, limiting sidebar modules strictly to daily attendance checking sheet panels. This secures critical financial data."

---

## Part 3: Material Rates & AI Supplier Suggestions (Time: 1:45 - 2:45)

* **Visual:**
  Log in as **Procurement** (`procurement / procure123`) and navigate to the **Material Rates** page. Show the AI Smart Supplier Advisor listing recommended vendors, the price history comparison table, and toggle the Selected Material dropdown to update the custom SVG Line Trend Chart.
* **Audio Voiceover:**
  "Let's explore procurement intelligence. In the Material Rates tab, the system displays live market quotes alongside historical rate variations. BuildFlow features an automated AI Smart Supplier Advisor. It weighs supplier rating indices against quote prices to recommend the most optimal vendor. Below, our custom SVG trend graphs calculate pricing movements over time, providing direct procurement insights."

---

## Part 4: Purchase Order Flow & Budget Protection (Time: 2:45 - 3:45)

* **Visual:**
  Navigate to **Purchase Orders**. 
  1. Click **Generate PO**. Select *Metro Station Plaza* and *Tata Steel*. Select a material, input a high quantity (e.g., 900 tons) to exceed the budget, and submit.
  2. Show the pop-up warning stating that a Project Budget Overrun has been flagged, and show that a new alert warning has appeared under the Notification Bell dropdown.
  3. Log back in as **Admin** to click **Approve PO**, and show that it successfully compiles and spawns a pending invoice ledger item.
* **Audio Voiceover:**
  "Let's generate a Purchase Order. During PO creation, our backend runs automated budget checks. If the PO cost exceeds the target site's remaining budget, BuildFlow logs an audit trail, tags the PO, and pushes a real-time 'Budget Overrun Critical Warning' to the manager's notification panel. Once a PO is reviewed and approved by an authorized administrator, the system automatically creates a pending billing invoice shell under accounts payable."

---

## Part 5: Labour Sheets, Equipment & Reports (Time: 3:45 - 5:00)

* **Visual:**
  1. Navigate to **Labour & Attendance**. Click the *Payroll Report* tab to show the aggregated wages calculations.
  2. Navigate to **Equipment**. Highlight the CAT excavator due for service within 7 days, marked with an orange warning indicator.
  3. Navigate to **Reports**. Click **Download PDF** for *Accounts Payable* and open the generated PDF document.
* **Audio Voiceover:**
  "Under Labour Management, site supervisors can check in daily worker attendance, while accounts staff review payroll outputs calculated from base rates and overtime. Our Equipment module tracks machinery allocations and flags maintenance notices when service deadlines approach. Finally, our Reporting system allows one-click downloads of CSV spreadsheets and formatted ReportLab PDF documents, making auditing simple. BuildFlow delivers a robust, secure, and modern approach to construction logistics."
