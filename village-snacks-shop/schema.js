// schema.js - Complete schema definition and initial seed for Village Snacks Shop Management System
import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Enable foreign keys and WAL mode for high performance & concurrency
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  const schema = `
  -- 1. Businesses
  CREATE TABLE IF NOT EXISTS businesses (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    tagline TEXT,
    address TEXT,
    phone TEXT,
    currency TEXT DEFAULT 'INR',
    reconciliation_mode TEXT DEFAULT 'sold_quantity', -- 'sold_quantity' (Mode A) or 'full_stock' (Mode B)
    weekly_closing_day TEXT DEFAULT 'Sunday',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- 2. Users (Partners, Owners, Employees)
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL, -- 'owner' or 'employee'
    phone TEXT,
    profit_share REAL DEFAULT 0.0, -- for partners/owners
    status TEXT DEFAULT 'active', -- 'active', 'inactive'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
  );

  -- 3. Categories
  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
  );

  -- 4. Items (Inventory Master)
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    category_id TEXT,
    name TEXT NOT NULL,
    photo_url TEXT,
    barcode TEXT,
    description TEXT,
    purchase_price REAL NOT NULL DEFAULT 0.0,
    selling_price REAL NOT NULL DEFAULT 0.0,
    initial_stock INTEGER NOT NULL DEFAULT 0,
    current_stock INTEGER NOT NULL DEFAULT 0,
    unit TEXT DEFAULT 'packet', -- 'packet', 'kg', 'piece', 'box'
    stock_threshold INTEGER DEFAULT 10,
    supplier_name TEXT,
    classification TEXT NOT NULL DEFAULT 'weekly', -- 'important_daily', 'weekly', 'other'
    status TEXT DEFAULT 'active', -- 'active', 'inactive'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL
  );

  -- 5. Stock Movements
  CREATE TABLE IF NOT EXISTS stock_movements (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    quantity INTEGER NOT NULL, -- positive for additions, negative for deductions
    movement_type TEXT NOT NULL, -- 'purchase', 'issue_to_employee', 'sale', 'return', 'damage', 'adjustment'
    reference_id TEXT, -- issue_id, sale_id, return_id, etc.
    remarks TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 6. Issue Transactions (Items handed to employee)
  CREATE TABLE IF NOT EXISTS issue_transactions (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    issued_by_id TEXT, -- owner or self-requested
    transaction_ref TEXT UNIQUE NOT NULL,
    issue_date DATE NOT NULL,
    total_items INTEGER DEFAULT 0,
    total_quantity INTEGER DEFAULT 0,
    total_estimated_value REAL DEFAULT 0.0,
    remarks TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(employee_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 7. Issue Transaction Items
  CREATE TABLE IF NOT EXISTS issue_transaction_items (
    id TEXT PRIMARY KEY,
    issue_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    selling_price_at_issue REAL NOT NULL,
    returned_quantity INTEGER DEFAULT 0,
    remaining_unsold INTEGER DEFAULT 0,
    damaged_quantity INTEGER DEFAULT 0,
    FOREIGN KEY(issue_id) REFERENCES issue_transactions(id) ON DELETE CASCADE,
    FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE
  );

  -- 8. Returns (Return Items Module)
  CREATE TABLE IF NOT EXISTS returns (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    issue_id TEXT,
    return_date DATE NOT NULL,
    status TEXT DEFAULT 'submitted', -- 'submitted', 'approved', 'rejected'
    remarks TEXT,
    photo_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(employee_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(issue_id) REFERENCES issue_transactions(id) ON DELETE SET NULL
  );

  -- 9. Return Items
  CREATE TABLE IF NOT EXISTS return_items (
    id TEXT PRIMARY KEY,
    return_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    reason TEXT,
    FOREIGN KEY(return_id) REFERENCES returns(id) ON DELETE CASCADE,
    FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE
  );

  -- 10. Sales Transactions
  CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    receipt_no TEXT UNIQUE NOT NULL,
    sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    customer_name TEXT,
    customer_phone TEXT,
    subtotal REAL NOT NULL DEFAULT 0.0,
    discount REAL DEFAULT 0.0,
    total_amount REAL NOT NULL DEFAULT 0.0,
    payment_method TEXT NOT NULL, -- 'cash', 'upi', 'card', 'other'
    remarks TEXT,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(employee_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 11. Sale Items
  CREATE TABLE IF NOT EXISTS sale_items (
    id TEXT PRIMARY KEY,
    sale_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    FOREIGN KEY(sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE
  );

  -- 12. Expenses
  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL, -- 'Shop Rent', 'Electricity', 'Transport', 'Stock Purchase', 'Employee Salary', 'Repairs', 'Packaging', 'Miscellaneous'
    amount REAL NOT NULL,
    payment_method TEXT NOT NULL, -- 'cash', 'upi', 'bank'
    expense_date DATE NOT NULL,
    paid_by TEXT,
    description TEXT,
    bill_photo_url TEXT,
    approval_status TEXT DEFAULT 'approved', -- 'pending', 'approved', 'rejected'
    approved_by_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 13. Daily Closings (Important Daily Items)
  CREATE TABLE IF NOT EXISTS daily_closings (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    closing_date DATE NOT NULL,
    reconciliation_mode TEXT NOT NULL,
    total_items_issued INTEGER DEFAULT 0,
    total_items_returned INTEGER DEFAULT 0,
    total_items_sold INTEGER DEFAULT 0,
    expected_sales_amount REAL DEFAULT 0.0,
    actual_cash REAL DEFAULT 0.0,
    actual_upi REAL DEFAULT 0.0,
    actual_other REAL DEFAULT 0.0,
    total_collected REAL DEFAULT 0.0,
    difference REAL DEFAULT 0.0, -- total_collected - expected_sales_amount
    status TEXT DEFAULT 'submitted', -- 'submitted', 'approved', 'rejected'
    approved_by_id TEXT,
    approval_remarks TEXT,
    employee_remarks TEXT,
    photo_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_at DATETIME,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(employee_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 14. Daily Closing Items
  CREATE TABLE IF NOT EXISTS daily_closing_items (
    id TEXT PRIMARY KEY,
    closing_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    issued_quantity INTEGER DEFAULT 0,
    returned_quantity INTEGER DEFAULT 0,
    remaining_stock INTEGER DEFAULT 0,
    damaged_quantity INTEGER DEFAULT 0,
    sold_quantity INTEGER DEFAULT 0,
    selling_price REAL DEFAULT 0.0,
    expected_sales_value REAL DEFAULT 0.0,
    FOREIGN KEY(closing_id) REFERENCES daily_closings(id) ON DELETE CASCADE,
    FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE
  );

  -- 15. Weekly Closings (Weekly Account Items)
  CREATE TABLE IF NOT EXISTS weekly_closings (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    week_start_date DATE NOT NULL,
    week_end_date DATE NOT NULL,
    total_items_issued INTEGER DEFAULT 0,
    total_items_returned INTEGER DEFAULT 0,
    total_remaining_stock INTEGER DEFAULT 0,
    total_damaged_quantity INTEGER DEFAULT 0,
    total_items_sold INTEGER DEFAULT 0,
    expected_sales_amount REAL DEFAULT 0.0,
    actual_cash REAL DEFAULT 0.0,
    actual_upi REAL DEFAULT 0.0,
    actual_other REAL DEFAULT 0.0,
    total_collected REAL DEFAULT 0.0,
    difference REAL DEFAULT 0.0,
    status TEXT DEFAULT 'submitted', -- 'submitted', 'approved', 'rejected'
    approved_by_id TEXT,
    approval_remarks TEXT,
    employee_remarks TEXT,
    photo_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_at DATETIME,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(employee_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 16. Weekly Closing Items
  CREATE TABLE IF NOT EXISTS weekly_closing_items (
    id TEXT PRIMARY KEY,
    closing_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    previous_week_stock INTEGER DEFAULT 0,
    issued_quantity INTEGER DEFAULT 0,
    returned_quantity INTEGER DEFAULT 0,
    remaining_stock INTEGER DEFAULT 0,
    damaged_quantity INTEGER DEFAULT 0,
    sold_quantity INTEGER DEFAULT 0,
    selling_price REAL DEFAULT 0.0,
    expected_sales_value REAL DEFAULT 0.0,
    FOREIGN KEY(closing_id) REFERENCES weekly_closings(id) ON DELETE CASCADE,
    FOREIGN KEY(item_id) REFERENCES items(id) ON DELETE CASCADE
  );

  -- 17. Partner Contributions & Withdrawals
  CREATE TABLE IF NOT EXISTS partner_accounts (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    partner_id TEXT NOT NULL,
    type TEXT NOT NULL, -- 'contribution', 'withdrawal', 'profit_payout'
    amount REAL NOT NULL,
    date DATE NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE,
    FOREIGN KEY(partner_id) REFERENCES users(id) ON DELETE CASCADE
  );

  -- 18. Audit Logs
  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    user_id TEXT,
    user_name TEXT,
    action TEXT NOT NULL, -- 'LOGIN', 'ISSUE_ITEMS', 'SUBMIT_DAILY_CLOSING', 'APPROVE_CLOSING', etc.
    details TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
  );

  -- 19. Notifications
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    business_id TEXT NOT NULL,
    target_role TEXT, -- 'owner', 'employee', 'all'
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info', -- 'info', 'warning', 'success', 'danger'
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(business_id) REFERENCES businesses(id) ON DELETE CASCADE
  );

  -- 20. Settings (Key-Value)
  CREATE TABLE IF NOT EXISTS settings (
    business_id TEXT NOT NULL,
    setting_key TEXT NOT NULL,
    setting_value TEXT,
    PRIMARY KEY(business_id, setting_key)
  );
  `;

  db.exec(schema);
  seedInitialData();
}

function seedInitialData() {
  const businessCheck = db.prepare('SELECT count(*) as count FROM businesses').get();
  if (businessCheck.count > 0) return;

  const busId = 'biz_village_01';
  db.prepare(`
    INSERT INTO businesses (id, name, tagline, address, phone, currency, reconciliation_mode, weekly_closing_day)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    busId,
    'Shree Krishna Village Snacks & Sweets',
    'Pure, Fresh & Authentic Village Snacks',
    'Main Bazaar Chowk, Rampur Village, Dist. Kanpur, UP',
    '+91 98765 43210',
    'INR',
    'sold_quantity',
    'Sunday'
  );

  // Default Passwords: hash of 'password123'
  const passwordHash = bcrypt.hashSync('password123', 10);

  // Seed Partners (Brothers)
  const p1Id = 'user_partner_ramesh';
  const p2Id = 'user_partner_suresh';
  const p3Id = 'user_partner_mahesh';
  const empId = 'user_employee_ramu';

  db.prepare(`
    INSERT INTO users (id, business_id, name, email, username, password_hash, role, phone, profit_share, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(p1Id, busId, 'Ramesh Sharma (Partner)', 'ramesh@villagesnacks.com', 'ramesh', passwordHash, 'owner', '+91 98765 11111', 40.0, 'active');

  db.prepare(`
    INSERT INTO users (id, business_id, name, email, username, password_hash, role, phone, profit_share, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(p2Id, busId, 'Suresh Sharma (Partner)', 'suresh@villagesnacks.com', 'suresh', passwordHash, 'owner', '+91 98765 22222', 30.0, 'active');

  db.prepare(`
    INSERT INTO users (id, business_id, name, email, username, password_hash, role, phone, profit_share, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(p3Id, busId, 'Mahesh Sharma (Partner)', 'mahesh@villagesnacks.com', 'mahesh', passwordHash, 'owner', '+91 98765 33333', 30.0, 'active');

  // Seed Employee
  db.prepare(`
    INSERT INTO users (id, business_id, name, email, username, password_hash, role, phone, profit_share, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(empId, busId, 'Ramu Lal (Shop Operator)', 'ramu@villagesnacks.com', 'ramu', passwordHash, 'employee', '+91 98765 44444', 0.0, 'active');

  // Seed Categories
  const catNamkeen = 'cat_namkeen';
  const catSweets = 'cat_sweets';
  const catBeverages = 'cat_beverages';
  const catBakery = 'cat_bakery';

  db.prepare('INSERT INTO categories (id, business_id, name, description) VALUES (?, ?, ?, ?)').run(catNamkeen, busId, 'Traditional Namkeen & Chips', 'Crispy and savory deep-fried snacks');
  db.prepare('INSERT INTO categories (id, business_id, name, description) VALUES (?, ?, ?, ?)').run(catSweets, busId, 'Daily Fresh Sweets', 'Freshly prepared milk and besan sweets');
  db.prepare('INSERT INTO categories (id, business_id, name, description) VALUES (?, ?, ?, ?)').run(catBeverages, busId, 'Cold Drinks & Tea', 'Packaged beverages, juices and curd');
  db.prepare('INSERT INTO categories (id, business_id, name, description) VALUES (?, ?, ?, ?)').run(catBakery, busId, 'Rusk & Biscuits', 'Local bakery toasts, biscuits and breads');

  // Seed Items (as specified in prompt: Item A, Item D as Important Daily; Item B, C, E, F, G as Weekly)
  const items = [
    {
      id: 'item_a',
      name: 'Special Kaju Katli / Pure Ghee Sweets Box (Item A)',
      cat: catSweets,
      p_price: 350.0,
      s_price: 450.0,
      stock: 50,
      unit: 'box',
      classification: 'important_daily',
      photo: 'https://images.unsplash.com/photo-1599785209707-a456fc1337bb?w=500&auto=format&fit=crop&q=60'
    },
    {
      id: 'item_b',
      name: 'Ratlami Spicy Sev 500g (Item B)',
      cat: catNamkeen,
      p_price: 80.0,
      s_price: 110.0,
      stock: 120,
      unit: 'packet',
      classification: 'weekly',
      photo: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=500&auto=format&fit=crop&q=60'
    },
    {
      id: 'item_c',
      name: 'Crispy Masala Banana Chips (Item C)',
      cat: catNamkeen,
      p_price: 35.0,
      s_price: 50.0,
      stock: 150,
      unit: 'packet',
      classification: 'weekly',
      photo: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=500&auto=format&fit=crop&q=60'
    },
    {
      id: 'item_d',
      name: 'Fresh Paneer / Khoya Sweets Tray (Item D)',
      cat: catSweets,
      p_price: 220.0,
      s_price: 300.0,
      stock: 60,
      unit: 'box',
      classification: 'important_daily',
      photo: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=500&auto=format&fit=crop&q=60'
    },
    {
      id: 'item_e',
      name: 'Roasted Salted Peanuts 250g (Item E)',
      cat: catNamkeen,
      p_price: 40.0,
      s_price: 60.0,
      stock: 100,
      unit: 'packet',
      classification: 'weekly',
      photo: 'https://images.unsplash.com/photo-1567894340315-735d7c361db0?w=500&auto=format&fit=crop&q=60'
    },
    {
      id: 'item_f',
      name: 'Elaichi Suji Rusk Toast (Item F)',
      cat: catBakery,
      p_price: 30.0,
      s_price: 45.0,
      stock: 180,
      unit: 'packet',
      classification: 'weekly',
      photo: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=500&auto=format&fit=crop&q=60'
    },
    {
      id: 'item_g',
      name: 'Chilled Mango Lassi Bottle 250ml (Item G)',
      cat: catBeverages,
      p_price: 25.0,
      s_price: 35.0,
      stock: 140,
      unit: 'piece',
      classification: 'weekly',
      photo: 'https://images.unsplash.com/photo-1546883492-c923ea0f9ec3?w=500&auto=format&fit=crop&q=60'
    }
  ];

  const insertItem = db.prepare(`
    INSERT INTO items (
      id, business_id, category_id, name, photo_url, purchase_price, selling_price,
      initial_stock, current_stock, unit, stock_threshold, supplier_name, classification, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMovement = db.prepare(`
    INSERT INTO stock_movements (id, business_id, item_id, user_id, quantity, movement_type, remarks)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const it of items) {
    insertItem.run(
      it.id, busId, it.cat, it.name, it.photo, it.p_price, it.s_price,
      it.stock, it.stock, it.unit, 15, 'Kanpur Wholesale Hub', it.classification, 'active'
    );
    insertMovement.run('mov_' + it.id, busId, it.id, p1Id, it.stock, 'purchase', 'Initial stock purchase');
  }

  // Seed initial notification
  db.prepare(`
    INSERT INTO notifications (id, business_id, target_role, title, message, type)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('notif_01', busId, 'owner', 'Welcome to Village Snacks Management', 'System initialized with Partner & Employee accounts ready for remote monitoring.', 'info');

  // Seed initial audit log
  db.prepare(`
    INSERT INTO audit_logs (id, business_id, user_id, user_name, action, details)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run('audit_01', busId, p1Id, 'Ramesh Sharma', 'SYSTEM_INITIALIZATION', 'Configured store parameters, default classifications and inventory items.');
}

export { db };
