// Crash-Proof Process Protection for 24/7 Daily Operation
process.on('uncaughtException', (err) => {
  console.error('[CRITICAL] Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason, promise) => {
  console.error('[CRITICAL] Unhandled Rejection at:', promise, 'reason:', reason);
});

// server.js - Real-time Express Backend with WebSocket synchronization & Full Accounting Engine
import express from 'express';
import http from 'http';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initDatabase, db } from './schema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JWT_SECRET = process.env.JWT_SECRET || 'village_snacks_secret_key_2026_partnership_safe';
const PORT = process.env.PORT || 5000;

// Initialize Database & Tables
initDatabase();

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads folder
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}
app.use('/uploads', express.static(uploadsDir));

// Generic File Upload Endpoint (Supports JPG, PNG, WEBP, and PDF)
app.post('/api/upload', (req, res) => {
  try {
    const { fileData, fileName, fileType } = req.body;
    if (!fileData) {
      return res.status(400).json({ error: 'No file data provided' });
    }

    // Determine extension
    let ext = '.jpg';
    if (fileType) {
      if (fileType.includes('pdf')) ext = '.pdf';
      else if (fileType.includes('png')) ext = '.png';
      else if (fileType.includes('webp')) ext = '.webp';
      else if (fileType.includes('jpeg') || fileType.includes('jpg')) ext = '.jpg';
    } else if (fileName) {
      const match = fileName.match(/\.[0-9a-z]+$/i);
      if (match) ext = match[0].toLowerCase();
    }

    // Extract raw base64 data
    const base64Data = fileData.replace(/^data:[^;]+;base64,/, '');
    const uniqueFileName = `doc_${Date.now()}_${uuidv4().slice(0, 8)}${ext}`;
    const filePath = path.join(uploadsDir, uniqueFileName);

    fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));

    const fileUrl = `/uploads/${uniqueFileName}`;
    res.json({
      success: true,
      fileUrl,
      fileName: fileName || uniqueFileName,
      fileType: ext.replace('.', '')
    });
  } catch (err) {
    console.error('File upload error:', err);
    res.status(500).json({ error: 'Failed to upload file' });
  }
});

// --- REAL-TIME WEBSOCKET BROADCAST SYSTEM ---
const connectedClients = new Set();

wss.on('connection', (ws) => {
  connectedClients.add(ws);
  ws.send(JSON.stringify({ type: 'CONNECTED', message: 'Real-time synchronization connected' }));

  ws.on('close', () => {
    connectedClients.delete(ws);
  });
});

export function broadcastEvent(eventType, payload) {
  const msg = JSON.stringify({ type: eventType, data: payload, timestamp: new Date().toISOString() });
  for (const client of connectedClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  }
}

// Helper: Record Audit Log
export function logAudit(businessId, userId, userName, action, details, ip = '127.0.0.1') {
  try {
    const id = 'audit_' + uuidv4();
    db.prepare(`
      INSERT INTO audit_logs (id, business_id, user_id, user_name, action, details, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, businessId, userId, userName, action, typeof details === 'string' ? details : JSON.stringify(details), ip);
    
    broadcastEvent('AUDIT_LOG_ADDED', { id, action, userName, details });
  } catch (err) {
    console.error('Audit log failure:', err);
  }
}

// Helper: Push In-App Notification
export function pushNotification(businessId, targetRole, title, message, type = 'info') {
  try {
    const id = 'notif_' + uuidv4();
    db.prepare(`
      INSERT INTO notifications (id, business_id, target_role, title, message, type)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, businessId, targetRole, title, message, type);

    broadcastEvent('NOTIFICATION_CREATED', { id, targetRole, title, message, type });
  } catch (err) {
    console.error('Notification failure:', err);
  }
}

// --- AUTHENTICATION MIDDLEWARES ---
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Authentication token missing' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user;
    next();
  });
}

function requireOwner(req, res, next) {
  if (req.user?.role !== 'owner') {
    return res.status(403).json({ error: 'Access denied: Partner/Owner privilege required' });
  }
  next();
}

// --- AUTH ROUTES ---
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username/Email and Password are required' });
  }

  const user = db.prepare(`
    SELECT u.*, b.name as business_name, b.reconciliation_mode, b.currency, b.weekly_closing_day
    FROM users u
    JOIN businesses b ON u.business_id = b.id
    WHERE (u.username = ? OR u.email = ?) AND u.status = 'active'
  `).get(username, username);

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials or inactive account' });
  }

  const validPassword = bcrypt.compareSync(password, user.password_hash);
  if (!validPassword) {
    logAudit(user.business_id, user.id, user.name, 'FAILED_LOGIN', `Failed login attempt for username: ${username}`, req.ip);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const tokenPayload = {
    id: user.id,
    businessId: user.business_id,
    name: user.name,
    email: user.email,
    username: user.username,
    role: user.role,
    profitShare: user.profit_share
  };

  const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });

  logAudit(user.business_id, user.id, user.name, 'LOGIN', `User ${user.name} logged in successfully`, req.ip);

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      businessId: user.business_id,
      businessName: user.business_name,
      profitShare: user.profit_share,
      reconciliationMode: user.reconciliation_mode,
      currency: user.currency,
      weeklyClosingDay: user.weekly_closing_day
    }
  });
});

// --- PARTNER REGISTRATION WITH LIMITED INVITATION CODE ---
app.post('/api/auth/register-partner', (req, res) => {
  const { invite_code, name, username, email, password, phone } = req.body;
  if (!invite_code || !name || !username || !password) {
    return res.status(400).json({ error: 'Invite code, name, username, and password are required' });
  }

  // Validate Invitation Code
  const invite = db.prepare(`
    SELECT * FROM partner_invites 
    WHERE code = ? AND status = 'active'
  `).get(invite_code.trim().toUpperCase());

  if (!invite) {
    return res.status(400).json({ error: 'Invalid or inactive Partner Invitation Code' });
  }

  if (invite.max_uses > 0 && invite.used_count >= invite.max_uses) {
    return res.status(400).json({ error: 'This Partner Invitation Code has reached its maximum usage limit.' });
  }

  // Check if username or email already exists
  const existingUser = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email || `${username}@villagesnacks.com`);
  if (existingUser) {
    return res.status(400).json({ error: 'Username or email is already registered' });
  }

  const userId = 'user_partner_' + uuidv4().slice(0, 8);
  const passwordHash = bcrypt.hashSync(password, 10);
  const emailVal = email || `${username}@villagesnacks.com`;
  const profitShare = invite.default_profit_share || 0.0;

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO users (id, business_id, name, email, username, password_hash, role, phone, profit_share, status)
      VALUES (?, ?, ?, ?, ?, ?, 'owner', ?, ?, 'active')
    `).run(userId, invite.business_id, name, emailVal, username, passwordHash, phone || '', profitShare);

    const newUsedCount = invite.used_count + 1;
    const isExhausted = invite.max_uses > 0 && newUsedCount >= invite.max_uses;

    db.prepare(`
      UPDATE partner_invites 
      SET used_count = ?, status = ?
      WHERE id = ?
    `).run(newUsedCount, isExhausted ? 'exhausted' : 'active', invite.id);
  });

  try {
    tx();
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create partner account' });
  }

  const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(invite.business_id);

  logAudit(invite.business_id, userId, name, 'PARTNER_SELF_REGISTER', `Partner registered using invite code ${invite_code}. Profit share: ${profitShare}%`, req.ip);
  pushNotification(invite.business_id, 'owner', 'New Partner Registered', `${name} joined the partnership using invite code ${invite_code}.`);

  const tokenPayload = {
    id: userId,
    businessId: invite.business_id,
    name,
    email: emailVal,
    username,
    role: 'owner',
    profitShare
  };

  const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });

  res.status(201).json({
    token,
    user: {
      id: userId,
      name,
      email: emailVal,
      username,
      role: 'owner',
      businessId: invite.business_id,
      businessName: business?.name || 'Village Snacks & Sweets',
      profitShare,
      reconciliationMode: business?.reconciliation_mode || 'sold_quantity',
      currency: business?.currency || 'INR',
      weeklyClosingDay: business?.weekly_closing_day || 'Sunday'
    }
  });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  const user = db.prepare(`
    SELECT u.id, u.business_id, u.name, u.email, u.username, u.role, u.profit_share,
           b.name as business_name, b.reconciliation_mode, b.currency, b.weekly_closing_day, b.address, b.phone
    FROM users u
    JOIN businesses b ON u.business_id = b.id
    WHERE u.id = ?
  `).get(req.user.id);

  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// --- DASHBOARD METRICS ---
app.get('/api/dashboard/metrics', authenticateToken, (req, res) => {
  const { businessId } = req.user;
  const today = new Date().toISOString().slice(0, 10);

  // Today Sales & Payments
  const salesSummary = db.prepare(`
    SELECT 
      COALESCE(SUM(total_amount), 0) as today_sales,
      COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN total_amount ELSE 0 END), 0) as today_cash,
      COALESCE(SUM(CASE WHEN payment_method = 'upi' THEN total_amount ELSE 0 END), 0) as today_upi,
      COALESCE(SUM(CASE WHEN payment_method = 'card' THEN total_amount ELSE 0 END), 0) as today_card,
      COALESCE(SUM(CASE WHEN payment_method = 'other' THEN total_amount ELSE 0 END), 0) as today_other,
      COUNT(id) as today_sales_count
    FROM sales
    WHERE business_id = ? AND date(sale_date) = ?
  `).get(businessId, today);

  // Today Expenses
  const expenseSummary = db.prepare(`
    SELECT COALESCE(SUM(amount), 0) as today_expenses, COUNT(id) as today_expense_count
    FROM expenses
    WHERE business_id = ? AND expense_date = ? AND approval_status = 'approved'
  `).get(businessId, today);

  // Total Stock & Low Stock Items
  const stockSummary = db.prepare(`
    SELECT 
      COUNT(id) as total_items,
      COALESCE(SUM(current_stock), 0) as total_stock_quantity,
      COALESCE(SUM(current_stock * selling_price), 0) as total_stock_selling_value,
      COALESCE(SUM(current_stock * purchase_price), 0) as total_stock_cost_value,
      SUM(CASE WHEN current_stock <= stock_threshold AND current_stock > 0 THEN 1 ELSE 0 END) as low_stock_count,
      SUM(CASE WHEN current_stock = 0 THEN 1 ELSE 0 END) as out_of_stock_count
    FROM items
    WHERE business_id = ? AND status = 'active'
  `).get(businessId);

  // Pending Submissions & Approvals
  const pendingClosings = db.prepare(`
    SELECT 
      (SELECT COUNT(id) FROM daily_closings WHERE business_id = ? AND status = 'submitted') as pending_daily_closings,
      (SELECT COUNT(id) FROM weekly_closings WHERE business_id = ? AND status = 'submitted') as pending_weekly_closings,
      (SELECT COUNT(id) FROM expenses WHERE business_id = ? AND approval_status = 'pending') as pending_expenses
  `).get(businessId, businessId, businessId);

  // Today's latest Daily Closing status
  const todayClosing = db.prepare(`
    SELECT id, status, total_collected, expected_sales_amount, difference
    FROM daily_closings
    WHERE business_id = ? AND closing_date = ?
    ORDER BY created_at DESC LIMIT 1
  `).get(businessId, today);

  // Recent 8 Sales
  const recentSales = db.prepare(`
    SELECT s.id, s.receipt_no, s.sale_date, s.total_amount, s.payment_method, u.name as employee_name
    FROM sales s
    JOIN users u ON s.employee_id = u.id
    WHERE s.business_id = ?
    ORDER BY s.sale_date DESC LIMIT 8
  `).all(businessId);

  // Recent 8 Stock movements
  const recentMovements = db.prepare(`
    SELECT sm.id, sm.quantity, sm.movement_type, sm.remarks, sm.created_at, i.name as item_name, u.name as user_name
    FROM stock_movements sm
    JOIN items i ON sm.item_id = i.id
    JOIN users u ON sm.user_id = u.id
    WHERE sm.business_id = ?
    ORDER BY sm.created_at DESC LIMIT 8
  `).all(businessId);

  // Today Net Cash Expected
  const netCash = (salesSummary.today_cash || 0) - (expenseSummary.today_expenses || 0);

  res.json({
    today,
    salesSummary,
    expenseSummary,
    netCash,
    stockSummary,
    pendingClosings,
    todayClosing,
    recentSales,
    recentMovements
  });
});

// --- INVENTORY & CATEGORY MANAGEMENT ---
app.get('/api/categories', authenticateToken, (req, res) => {
  const categories = db.prepare(`SELECT * FROM categories WHERE business_id = ? ORDER BY name ASC`).all(req.user.businessId);
  res.json(categories);
});

app.post('/api/categories', authenticateToken, requireOwner, (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'Category name is required' });
  const id = 'cat_' + uuidv4();
  db.prepare(`INSERT INTO categories (id, business_id, name, description) VALUES (?, ?, ?, ?)`).run(id, req.user.businessId, name, description || '');
  logAudit(req.user.businessId, req.user.id, req.user.name, 'CREATE_CATEGORY', `Created category: ${name}`);
  broadcastEvent('CATEGORY_UPDATED', { id, name });
  res.status(201).json({ id, name, description });
});

app.get('/api/items', authenticateToken, (req, res) => {
  const items = db.prepare(`
    SELECT i.*, c.name as category_name
    FROM items i
    LEFT JOIN categories c ON i.category_id = c.id
    WHERE i.business_id = ?
    ORDER BY 
      CASE WHEN i.classification = 'important_daily' THEN 1
           WHEN i.classification = 'weekly' THEN 2
           ELSE 3 END,
      i.name ASC
  `).all(req.user.businessId);
  res.json(items);
});

app.post('/api/items', authenticateToken, requireOwner, (req, res) => {
  const {
    name, category_id, photo_url, barcode, description,
    purchase_price, selling_price, initial_stock, current_stock, unit,
    pieces_per_packet, stock_threshold, supplier_name, classification
  } = req.body;

  if (!name || selling_price === undefined) {
    return res.status(400).json({ error: 'Name and selling price are mandatory' });
  }

  const id = 'item_' + uuidv4();
  const initStock = parseInt(current_stock !== undefined ? current_stock : initial_stock) || 0;
  const pieces = parseInt(pieces_per_packet) || 1;

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO items (
        id, business_id, category_id, name, photo_url, barcode, description,
        purchase_price, selling_price, initial_stock, current_stock, unit,
        pieces_per_packet, stock_threshold, supplier_name, classification, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `).run(
      id, req.user.businessId, category_id || null, name, photo_url || '', barcode || null, description || '',
      parseFloat(purchase_price) || 0, parseFloat(selling_price) || 0, initStock, initStock,
      unit || 'packet', pieces, parseInt(stock_threshold) || 10, supplier_name || '', classification || 'weekly'
    );

    if (initStock > 0) {
      db.prepare(`
        INSERT INTO stock_movements (id, business_id, item_id, user_id, quantity, movement_type, remarks)
        VALUES (?, ?, ?, ?, ?, 'purchase', 'Initial inventory stock')
      `).run('mov_' + uuidv4(), req.user.businessId, id, req.user.id, initStock);
    }
  });

  tx();

  logAudit(req.user.businessId, req.user.id, req.user.name, 'CREATE_ITEM', `Added item: ${name} with stock ${initStock} (${pieces} per pack)`);
  broadcastEvent('INVENTORY_CHANGED', { itemId: id, name });
  res.status(201).json({ id, name });
});

app.put('/api/items/:id', authenticateToken, requireOwner, (req, res) => {
  const { id } = req.params;
  const {
    name, category_id, photo_url, barcode, description,
    purchase_price, selling_price, current_stock, unit, pieces_per_packet,
    stock_threshold, supplier_name, classification, status
  } = req.body;

  const prevItem = db.prepare('SELECT * FROM items WHERE id = ? AND business_id = ?').get(id, req.user.businessId);
  if (!prevItem) return res.status(404).json({ error: 'Item not found' });

  const updatedStock = current_stock !== undefined ? parseInt(current_stock) : prevItem.current_stock;
  const pieces = parseInt(pieces_per_packet) || (prevItem.pieces_per_packet || 1);

  db.prepare(`
    UPDATE items SET
      name = ?, category_id = ?, photo_url = ?, barcode = ?, description = ?,
      purchase_price = ?, selling_price = ?, current_stock = ?, unit = ?,
      pieces_per_packet = ?, stock_threshold = ?, supplier_name = ?,
      classification = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND business_id = ?
  `).run(
    name, category_id || null, photo_url, barcode, description,
    parseFloat(purchase_price) || 0, parseFloat(selling_price) || 0, updatedStock, unit,
    pieces, parseInt(stock_threshold) || 10, supplier_name, classification, status || 'active',
    id, req.user.businessId
  );

  // If stock was modified during edit, record movement log
  if (current_stock !== undefined && parseInt(current_stock) !== prevItem.current_stock) {
    const diff = parseInt(current_stock) - prevItem.current_stock;
    db.prepare(`
      INSERT INTO stock_movements (id, business_id, item_id, user_id, quantity, movement_type, remarks)
      VALUES (?, ?, ?, ?, ?, 'adjustment', 'Manual stock edit from product modal')
    `).run('mov_' + uuidv4(), req.user.businessId, id, req.user.id, diff);
  }

  logAudit(
    req.user.businessId, req.user.id, req.user.name, 'UPDATE_ITEM',
    `Updated item: ${name}. Stock: ${prevItem.current_stock} -> ${updatedStock}, Pieces/pack: ${pieces}`
  );

  broadcastEvent('INVENTORY_CHANGED', { itemId: id });
  res.json({ success: true, message: 'Item updated successfully' });
});

app.delete('/api/items/:id', authenticateToken, requireOwner, (req, res) => {
  const { id } = req.params;
  const item = db.prepare('SELECT * FROM items WHERE id = ? AND business_id = ?').get(id, req.user.businessId);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  db.prepare('DELETE FROM items WHERE id = ? AND business_id = ?').run(id, req.user.businessId);

  logAudit(req.user.businessId, req.user.id, req.user.name, 'DELETE_ITEM', `Deleted item: ${item.name} (ID: ${id})`);
  broadcastEvent('INVENTORY_CHANGED', { itemId: id, action: 'deleted' });
  res.json({ success: true, message: 'Item deleted successfully' });
});

// Adjust stock manually (Stock Management)
app.post('/api/items/:id/adjust-stock', authenticateToken, requireOwner, (req, res) => {
  const { id } = req.params;
  const { adjustment_quantity, movement_type, remarks } = req.body;
  const qty = parseInt(adjustment_quantity);

  if (isNaN(qty) || qty === 0) {
    return res.status(400).json({ error: 'Invalid adjustment quantity' });
  }

  const item = db.prepare('SELECT * FROM items WHERE id = ? AND business_id = ?').get(id, req.user.businessId);
  if (!item) return res.status(404).json({ error: 'Item not found' });

  const newStock = item.current_stock + qty;
  if (newStock < 0) {
    return res.status(400).json({ error: 'Stock cannot become negative' });
  }

  const tx = db.transaction(() => {
    db.prepare('UPDATE items SET current_stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newStock, id);
    db.prepare(`
      INSERT INTO stock_movements (id, business_id, item_id, user_id, quantity, movement_type, remarks)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run('mov_' + uuidv4(), req.user.businessId, id, req.user.id, qty, movement_type || 'adjustment', remarks || 'Manual stock adjustment');
  });

  tx();

  logAudit(req.user.businessId, req.user.id, req.user.name, 'STOCK_ADJUSTMENT', `Adjusted stock for ${item.name} by ${qty}. New stock: ${newStock}`);
  broadcastEvent('INVENTORY_CHANGED', { itemId: id, newStock });
  res.json({ success: true, newStock });
});

// --- ISSUE CART & TRANSACTIONS ---
app.post('/api/issues', authenticateToken, (req, res) => {
  const { items: issueItems, remarks } = req.body;
  if (!issueItems || !Array.isArray(issueItems) || issueItems.length === 0) {
    return res.status(400).json({ error: 'Cart is empty. Please select items to issue.' });
  }

  const issueId = 'issue_' + uuidv4();
  const txRef = 'ISSUE-' + Date.now().toString().slice(-6);
  const today = new Date().toISOString().slice(0, 10);
  const employeeId = req.user.role === 'employee' ? req.user.id : (req.body.employee_id || req.user.id);

  let totalQty = 0;
  let totalVal = 0;

  const tx = db.transaction(() => {
    // 1. Insert parent issue_transaction first to satisfy foreign key constraints
    db.prepare(`
      INSERT INTO issue_transactions (
        id, business_id, employee_id, issued_by_id, transaction_ref, issue_date,
        total_items, total_quantity, total_estimated_value, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      issueId, req.user.businessId, employeeId, req.user.id, txRef, today,
      issueItems.length, 0, 0, remarks || 'Item distribution for selling'
    );

    for (const item of issueItems) {
      const dbItem = db.prepare('SELECT * FROM items WHERE id = ? AND business_id = ?').get(item.item_id, req.user.businessId);
      if (!dbItem) throw new Error(`Item ${item.item_id} not found`);

      const qty = parseInt(item.quantity);
      if (qty <= 0) throw new Error(`Invalid quantity for ${dbItem.name}`);
      if (dbItem.current_stock < qty) {
        throw new Error(`Insufficient stock for ${dbItem.name}. Available: ${dbItem.current_stock}, Requested: ${qty}`);
      }

      const itemVal = qty * dbItem.selling_price;
      totalQty += qty;
      totalVal += itemVal;

      // Deduct main shop stock
      db.prepare('UPDATE items SET current_stock = current_stock - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(qty, item.item_id);

      // Record stock movement (issue_to_employee)
      db.prepare(`
        INSERT INTO stock_movements (id, business_id, item_id, user_id, quantity, movement_type, reference_id, remarks)
        VALUES (?, ?, ?, ?, ?, 'issue_to_employee', ?, ?)
      `).run('mov_' + uuidv4(), req.user.businessId, item.item_id, req.user.id, -qty, issueId, `Issued to employee via ${txRef}`);

      // Record issue item details
      db.prepare(`
        INSERT INTO issue_transaction_items (id, issue_id, item_id, quantity, selling_price_at_issue)
        VALUES (?, ?, ?, ?, ?)
      `).run('iti_' + uuidv4(), issueId, item.item_id, qty, dbItem.selling_price);
    }

    // Update parent with computed total quantity and value
    db.prepare(`
      UPDATE issue_transactions
      SET total_quantity = ?, total_estimated_value = ?
      WHERE id = ?
    `).run(totalQty, totalVal, issueId);
  });

  try {
    tx();
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  logAudit(req.user.businessId, req.user.id, req.user.name, 'ISSUE_ITEMS', `Generated issue ${txRef} with ${totalQty} items (Value: INR ${totalVal})`);
  pushNotification(req.user.businessId, 'owner', 'New Items Issued', `${req.user.name} recorded an issue of ${totalQty} items (${txRef}).`);
  broadcastEvent('ISSUE_CREATED', { issueId, txRef });
  broadcastEvent('INVENTORY_CHANGED', {});

  res.status(201).json({
    success: true,
    issueId,
    transactionRef: txRef,
    totalQuantity: totalQty,
    totalEstimatedValue: totalVal,
    message: 'Items successfully issued and receipt generated.'
  });
});

app.get('/api/issues', authenticateToken, (req, res) => {
  const { businessId } = req.user;
  const whereRole = req.user.role === 'employee' ? 'AND it.employee_id = ?' : '';
  const params = req.user.role === 'employee' ? [businessId, req.user.id] : [businessId];

  const issues = db.prepare(`
    SELECT it.*, u.name as employee_name, ib.name as issued_by_name
    FROM issue_transactions it
    JOIN users u ON it.employee_id = u.id
    LEFT JOIN users ib ON it.issued_by_id = ib.id
    WHERE it.business_id = ? ${whereRole}
    ORDER BY it.created_at DESC
  `).all(...params);

  res.json(issues);
});

app.get('/api/issues/:id', authenticateToken, (req, res) => {
  const issue = db.prepare(`
    SELECT it.*, u.name as employee_name, b.name as business_name, b.address as business_address, b.phone as business_phone
    FROM issue_transactions it
    JOIN users u ON it.employee_id = u.id
    JOIN businesses b ON it.business_id = b.id
    WHERE it.id = ? AND it.business_id = ?
  `).get(req.params.id, req.user.businessId);

  if (!issue) return res.status(404).json({ error: 'Issue transaction not found' });

  const items = db.prepare(`
    SELECT iti.*, i.name as item_name, i.photo_url, i.unit, i.classification
    FROM issue_transaction_items iti
    JOIN items i ON iti.item_id = i.id
    WHERE iti.issue_id = ?
  `).all(req.params.id);

  res.json({ ...issue, items });
});

// --- RETURN ITEMS MODULE ---
app.post('/api/returns', authenticateToken, (req, res) => {
  const { issue_id, return_items: returnItems, remarks, photo_url } = req.body;
  if (!returnItems || !Array.isArray(returnItems) || returnItems.length === 0) {
    return res.status(400).json({ error: 'No items selected for return' });
  }

  const returnId = 'ret_' + uuidv4();
  const today = new Date().toISOString().slice(0, 10);
  const employeeId = req.user.role === 'employee' ? req.user.id : (req.body.employee_id || req.user.id);

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO returns (id, business_id, employee_id, issue_id, return_date, status, remarks, photo_url)
      VALUES (?, ?, ?, ?, ?, 'submitted', ?, ?)
    `).run(returnId, req.user.businessId, employeeId, issue_id || null, today, remarks || 'Daily return submission', photo_url || null);

    for (const ret of returnItems) {
      const qty = parseInt(ret.quantity);
      if (qty <= 0) continue;

      // Update item in return_items
      db.prepare(`
        INSERT INTO return_items (id, return_id, item_id, quantity, reason)
        VALUES (?, ?, ?, ?, ?)
      `).run('reti_' + uuidv4(), returnId, ret.item_id, qty, ret.reason || 'Unsold stock returned');

      // Add back to shop inventory
      db.prepare('UPDATE items SET current_stock = current_stock + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(qty, ret.item_id);

      // Record stock movement (return)
      db.prepare(`
        INSERT INTO stock_movements (id, business_id, item_id, user_id, quantity, movement_type, reference_id, remarks)
        VALUES (?, ?, ?, ?, ?, 'return', ?, ?)
      `).run('mov_' + uuidv4(), req.user.businessId, ret.item_id, req.user.id, qty, returnId, `Returned stock by employee`);

      // If linked to issue transaction item, update returned_quantity
      if (issue_id) {
        db.prepare(`
          UPDATE issue_transaction_items
          SET returned_quantity = returned_quantity + ?
          WHERE issue_id = ? AND item_id = ?
        `).run(qty, issue_id, ret.item_id);
      }
    }
  });

  try {
    tx();
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  logAudit(req.user.businessId, req.user.id, req.user.name, 'RETURN_ITEMS', `Recorded return: ${returnId}`);
  pushNotification(req.user.businessId, 'owner', 'Important Items Returned', `${req.user.name} submitted returns for inspection.`);
  broadcastEvent('RETURN_SUBMITTED', { returnId });
  broadcastEvent('INVENTORY_CHANGED', {});

  res.status(201).json({ success: true, returnId, message: 'Return recorded successfully' });
});

app.get('/api/returns', authenticateToken, (req, res) => {
  const returns = db.prepare(`
    SELECT r.*, u.name as employee_name, it.transaction_ref
    FROM returns r
    JOIN users u ON r.employee_id = u.id
    LEFT JOIN issue_transactions it ON r.issue_id = it.id
    WHERE r.business_id = ?
    ORDER BY r.created_at DESC
  `).all(req.user.businessId);

  res.json(returns);
});

app.get('/api/returns/:id', authenticateToken, (req, res) => {
  const returnTx = db.prepare(`
    SELECT r.*, u.name as employee_name, b.name as business_name
    FROM returns r
    JOIN users u ON r.employee_id = u.id
    JOIN businesses b ON r.business_id = b.id
    WHERE r.id = ? AND r.business_id = ?
  `).get(req.params.id, req.user.businessId);

  if (!returnTx) return res.status(404).json({ error: 'Return transaction not found' });

  const items = db.prepare(`
    SELECT ri.*, i.name as item_name, i.photo_url, i.selling_price
    FROM return_items ri
    JOIN items i ON ri.item_id = i.id
    WHERE ri.return_id = ?
  `).all(req.params.id);

  res.json({ ...returnTx, items });
});

// --- SALES MODULE ---
app.post('/api/sales', authenticateToken, (req, res) => {
  const { items: saleItems, customer_name, customer_phone, discount, payment_method, remarks } = req.body;
  if (!saleItems || !Array.isArray(saleItems) || saleItems.length === 0) {
    return res.status(400).json({ error: 'No items in sale transaction' });
  }

  const saleId = 'sale_' + uuidv4();
  const receiptNo = 'RCP-' + Date.now().toString().slice(-6);
  const employeeId = req.user.id;
  const disc = parseFloat(discount) || 0;

  let subtotal = 0;

  const tx = db.transaction(() => {
    for (const item of saleItems) {
      const dbItem = db.prepare('SELECT * FROM items WHERE id = ? AND business_id = ?').get(item.item_id, req.user.businessId);
      if (!dbItem) throw new Error(`Item ${item.item_id} not found`);

      const qty = parseInt(item.quantity);
      if (qty <= 0) throw new Error(`Invalid quantity for ${dbItem.name}`);

      const unitPrice = parseFloat(item.unit_price) || dbItem.selling_price;
      const lineTotal = qty * unitPrice;
      subtotal += lineTotal;

      db.prepare(`
        INSERT INTO sale_items (id, sale_id, item_id, quantity, unit_price, total_price)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run('si_' + uuidv4(), saleId, item.item_id, qty, unitPrice, lineTotal);

      // Record stock movement (sale)
      db.prepare(`
        INSERT INTO stock_movements (id, business_id, item_id, user_id, quantity, movement_type, reference_id, remarks)
        VALUES (?, ?, ?, ?, ?, 'sale', ?, ?)
      `).run('mov_' + uuidv4(), req.user.businessId, item.item_id, req.user.id, -qty, saleId, `Sale receipt ${receiptNo}`);
    }

    const totalAmount = Math.max(0, subtotal - disc);

    db.prepare(`
      INSERT INTO sales (
        id, business_id, employee_id, receipt_no, customer_name, customer_phone,
        subtotal, discount, total_amount, payment_method, remarks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      saleId, req.user.businessId, employeeId, receiptNo, customer_name || '', customer_phone || '',
      subtotal, disc, totalAmount, payment_method || 'cash', remarks || ''
    );
  });

  try {
    tx();
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  logAudit(req.user.businessId, req.user.id, req.user.name, 'SALE', `Created sale ${receiptNo} for INR ${Math.max(0, subtotal - disc)} via ${payment_method}`);
  broadcastEvent('SALE_RECORDED', { saleId, receiptNo, amount: subtotal - disc });
  broadcastEvent('INVENTORY_CHANGED', {});

  res.status(201).json({
    success: true,
    saleId,
    receiptNo,
    subtotal,
    discount: disc,
    totalAmount: subtotal - disc,
    paymentMethod: payment_method
  });
});

app.get('/api/sales', authenticateToken, (req, res) => {
  const { date_from, date_to } = req.query;
  let query = `
    SELECT s.*, u.name as employee_name
    FROM sales s
    JOIN users u ON s.employee_id = u.id
    WHERE s.business_id = ?
  `;
  const params = [req.user.businessId];

  if (date_from) {
    query += ' AND date(s.sale_date) >= ?';
    params.push(date_from);
  }
  if (date_to) {
    query += ' AND date(s.sale_date) <= ?';
    params.push(date_to);
  }

  query += ' ORDER BY s.sale_date DESC LIMIT 100';

  const sales = db.prepare(query).all(...params);
  res.json(sales);
});

app.get('/api/sales/:id', authenticateToken, (req, res) => {
  const sale = db.prepare(`
    SELECT s.*, u.name as employee_name, b.name as business_name, b.address as business_address, b.phone as business_phone, b.currency
    FROM sales s
    JOIN users u ON s.employee_id = u.id
    JOIN businesses b ON s.business_id = b.id
    WHERE s.id = ? AND s.business_id = ?
  `).get(req.params.id, req.user.businessId);

  if (!sale) return res.status(404).json({ error: 'Sale record not found' });

  const items = db.prepare(`
    SELECT si.*, i.name as item_name, i.unit
    FROM sale_items si
    JOIN items i ON si.item_id = i.id
    WHERE si.sale_id = ?
  `).all(req.params.id);

  res.json({ ...sale, items });
});

// --- EXPENSE MANAGEMENT ---
app.get('/api/expenses', authenticateToken, (req, res) => {
  const expenses = db.prepare(`
    SELECT e.*, u.name as recorded_by_name, ap.name as approved_by_name
    FROM expenses e
    JOIN users u ON e.user_id = u.id
    LEFT JOIN users ap ON e.approved_by_id = ap.id
    WHERE e.business_id = ?
    ORDER BY e.expense_date DESC
  `).all(req.user.businessId);

  res.json(expenses);
});

app.post('/api/expenses', authenticateToken, (req, res) => {
  const { 
    name, category, amount, payment_method, expense_date, 
    paid_by, description, bill_photo_url, include_in_weekly_closing 
  } = req.body;
  const amt = parseFloat(amount);
  if (!name || isNaN(amt) || amt <= 0) {
    return res.status(400).json({ error: 'Expense name and valid amount are required' });
  }

  const id = 'exp_' + uuidv4();
  const date = expense_date || new Date().toISOString().slice(0, 10);
  const status = req.user.role === 'owner' ? 'approved' : 'pending';
  const includeWeekly = include_in_weekly_closing === false || include_in_weekly_closing === 0 ? 0 : 1;

  db.prepare(`
    INSERT INTO expenses (
      id, business_id, user_id, name, category, amount, payment_method,
      expense_date, paid_by, description, bill_photo_url, approval_status, approved_by_id,
      include_in_weekly_closing
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, req.user.businessId, req.user.id, name, category || 'Miscellaneous', amt,
    payment_method || 'cash', date, paid_by || req.user.name, description || '',
    bill_photo_url || null, status, req.user.role === 'owner' ? req.user.id : null,
    includeWeekly
  );

  const weeklyTag = includeWeekly ? 'Included in Weekly Closing' : 'Kept Separate (Isolated)';
  logAudit(req.user.businessId, req.user.id, req.user.name, 'RECORD_EXPENSE', `Recorded expense: ${name} (INR ${amt}) - [${weeklyTag}]`);
  pushNotification(req.user.businessId, 'owner', 'Expense Recorded', `${req.user.name} recorded an expense of INR ${amt} under ${category} (${weeklyTag}).`);
  broadcastEvent('EXPENSE_RECORDED', { id, amount: amt, status, include_in_weekly_closing: includeWeekly });

  res.status(201).json({ id, message: 'Expense recorded successfully', status, include_in_weekly_closing: includeWeekly });
});

app.put('/api/expenses/:id/toggle-weekly', authenticateToken, requireOwner, (req, res) => {
  const { include_in_weekly_closing } = req.body;
  const val = include_in_weekly_closing ? 1 : 0;
  db.prepare(`
    UPDATE expenses SET include_in_weekly_closing = ? WHERE id = ? AND business_id = ?
  `).run(val, req.params.id, req.user.businessId);

  logAudit(req.user.businessId, req.user.id, req.user.name, 'EXPENSE_WEEKLY_TOGGLE', `Expense ${req.params.id} weekly inclusion set to ${val ? 'INCLUDED' : 'SEPARATE'}`);
  broadcastEvent('EXPENSE_STATUS_CHANGED', { id: req.params.id, include_in_weekly_closing: val });
  res.json({ success: true, message: `Expense updated to ${val ? 'included in weekly closing' : 'kept separate'}` });
});

app.put('/api/expenses/:id/approve', authenticateToken, requireOwner, (req, res) => {
  const { status } = req.body; // 'approved' or 'rejected'
  db.prepare(`
    UPDATE expenses SET approval_status = ?, approved_by_id = ? WHERE id = ? AND business_id = ?
  `).run(status || 'approved', req.user.id, req.params.id, req.user.businessId);

  logAudit(req.user.businessId, req.user.id, req.user.name, 'EXPENSE_APPROVAL', `Expense ${req.params.id} marked as ${status}`);
  broadcastEvent('EXPENSE_STATUS_CHANGED', { id: req.params.id, status });
  res.json({ success: true, message: `Expense marked as ${status}` });
});

// --- DAILY CLOSING MODULE (Important Daily Items) ---
app.get('/api/closings/daily/calculate-preview', authenticateToken, (req, res) => {
  const { date } = req.query;
  const closingDate = date || new Date().toISOString().slice(0, 10);
  const { businessId } = req.user;

  // Retrieve Business config for reconciliation mode
  const business = db.prepare('SELECT reconciliation_mode FROM businesses WHERE id = ?').get(businessId);
  const mode = business?.reconciliation_mode || 'sold_quantity';

  // Get all items marked as Important Daily Items
  const importantItems = db.prepare(`
    SELECT id, name, photo_url, selling_price, unit, current_stock
    FROM items
    WHERE business_id = ? AND classification = 'important_daily' AND status = 'active'
    ORDER BY name ASC
  `).all(businessId);

  // For each item, compute issued today and returned today
  const itemsCalculation = importantItems.map(item => {
    // Issued quantity for this item today
    const issuedRow = db.prepare(`
      SELECT COALESCE(SUM(iti.quantity), 0) as issued_qty
      FROM issue_transaction_items iti
      JOIN issue_transactions it ON iti.issue_id = it.id
      WHERE it.business_id = ? AND it.issue_date = ? AND iti.item_id = ?
    `).get(businessId, closingDate, item.id);

    // Returned quantity for this item today
    const returnedRow = db.prepare(`
      SELECT COALESCE(SUM(ri.quantity), 0) as returned_qty
      FROM return_items ri
      JOIN returns r ON ri.return_id = r.id
      WHERE r.business_id = ? AND r.return_date = ? AND ri.item_id = ?
    `).get(businessId, closingDate, item.id);

    const issued = issuedRow.issued_qty;
    const returned = returnedRow.returned_qty;
    const netAccounted = Math.max(0, issued - returned);

    // In Mode A (Sold Quantity): Sold = Issued - Returned
    const defaultSold = netAccounted;
    const expectedValue = defaultSold * item.selling_price;

    return {
      itemId: item.id,
      itemName: item.name,
      photoUrl: item.photo_url,
      unit: item.unit,
      sellingPrice: item.selling_price,
      issuedQuantity: issued,
      returnedQuantity: returned,
      netAccountedQuantity: netAccounted,
      remainingStock: 0,
      damagedQuantity: 0,
      soldQuantity: defaultSold,
      expectedSalesValue: expectedValue
    };
  });

  const totalIssued = itemsCalculation.reduce((acc, it) => acc + it.issuedQuantity, 0);
  const totalReturned = itemsCalculation.reduce((acc, it) => acc + it.returnedQuantity, 0);
  const totalSold = itemsCalculation.reduce((acc, it) => acc + it.soldQuantity, 0);
  const expectedAmount = itemsCalculation.reduce((acc, it) => acc + it.expectedSalesValue, 0);

  res.json({
    closingDate,
    reconciliationMode: mode,
    items: itemsCalculation,
    summary: {
      totalItemsIssued: totalIssued,
      totalItemsReturned: totalReturned,
      totalItemsSold: totalSold,
      expectedSalesAmount: expectedAmount
    }
  });
});

app.post('/api/closings/daily', authenticateToken, (req, res) => {
  const {
    closing_date, items: closingItems, actual_cash, actual_upi,
    actual_other, employee_remarks, photo_url
  } = req.body;

  const closingDate = closing_date || new Date().toISOString().slice(0, 10);
  const employeeId = req.user.id;
  const businessId = req.user.businessId;

  // Check if daily closing already exists for this date
  const existing = db.prepare('SELECT id, status FROM daily_closings WHERE business_id = ? AND closing_date = ?').get(businessId, closingDate);
  if (existing && existing.status === 'approved') {
    return res.status(400).json({ error: 'Daily closing for this date has already been approved and cannot be altered.' });
  }

  const business = db.prepare('SELECT reconciliation_mode FROM businesses WHERE id = ?').get(businessId);
  const mode = business?.reconciliation_mode || 'sold_quantity';

  let totalIssued = 0;
  let totalReturned = 0;
  let totalSold = 0;
  let expectedSalesAmount = 0;

  const cash = parseFloat(actual_cash) || 0;
  const upi = parseFloat(actual_upi) || 0;
  const other = parseFloat(actual_other) || 0;
  const totalCollected = cash + upi + other;

  const closingId = existing ? existing.id : 'dc_' + uuidv4();

  const tx = db.transaction(() => {
    if (existing) {
      db.prepare('DELETE FROM daily_closing_items WHERE closing_id = ?').run(closingId);
    }

    for (const it of closingItems) {
      const dbItem = db.prepare('SELECT * FROM items WHERE id = ? AND business_id = ?').get(it.itemId || it.item_id, businessId);
      if (!dbItem) continue;

      const issued = parseInt(it.issuedQuantity) || 0;
      const returned = parseInt(it.returnedQuantity) || 0;
      const remaining = parseInt(it.remainingStock) || 0;
      const damaged = parseInt(it.damagedQuantity) || 0;

      let sold = 0;
      if (mode === 'sold_quantity') {
        // Mode A: Sold = Issued - Returned
        sold = Math.max(0, issued - returned);
      } else {
        // Mode B: Sold = Issued - Returned - Damaged - Remaining
        sold = Math.max(0, issued - returned - damaged - remaining);
      }

      const expectedVal = sold * dbItem.selling_price;

      totalIssued += issued;
      totalReturned += returned;
      totalSold += sold;
      expectedSalesAmount += expectedVal;

      db.prepare(`
        INSERT INTO daily_closing_items (
          id, closing_id, item_id, issued_quantity, returned_quantity,
          remaining_stock, damaged_quantity, sold_quantity, selling_price, expected_sales_value
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'dci_' + uuidv4(), closingId, dbItem.id, issued, returned,
        remaining, damaged, sold, dbItem.selling_price, expectedVal
      );
    }

    const difference = totalCollected - expectedSalesAmount;

    if (existing) {
      db.prepare(`
        UPDATE daily_closings SET
          reconciliation_mode = ?, total_items_issued = ?, total_items_returned = ?,
          total_items_sold = ?, expected_sales_amount = ?, actual_cash = ?,
          actual_upi = ?, actual_other = ?, total_collected = ?, difference = ?,
          status = 'submitted', employee_remarks = ?, photo_url = ?, created_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        mode, totalIssued, totalReturned, totalSold, expectedSalesAmount,
        cash, upi, other, totalCollected, difference,
        employee_remarks || '', photo_url || null, closingId
      );
    } else {
      db.prepare(`
        INSERT INTO daily_closings (
          id, business_id, employee_id, closing_date, reconciliation_mode,
          total_items_issued, total_items_returned, total_items_sold, expected_sales_amount,
          actual_cash, actual_upi, actual_other, total_collected, difference,
          status, employee_remarks, photo_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?)
      `).run(
        closingId, businessId, employeeId, closingDate, mode,
        totalIssued, totalReturned, totalSold, expectedSalesAmount,
        cash, upi, other, totalCollected, difference,
        employee_remarks || '', photo_url || null
      );
    }
  });

  try {
    tx();
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const diffStr = (totalCollected - expectedSalesAmount) >= 0
    ? `Excess INR ${(totalCollected - expectedSalesAmount).toFixed(2)}`
    : `Shortage INR ${Math.abs(totalCollected - expectedSalesAmount).toFixed(2)}`;

  logAudit(businessId, req.user.id, req.user.name, 'SUBMIT_DAILY_CLOSING', `Submitted daily closing for ${closingDate}. Expected: INR ${expectedSalesAmount}, Collected: INR ${totalCollected}. (${diffStr})`);
  pushNotification(
    businessId, 'owner', 'Daily Closing Submitted',
    `${req.user.name} submitted daily closing for ${closingDate}. Difference: ${diffStr}`,
    (totalCollected - expectedSalesAmount) < 0 ? 'warning' : 'success'
  );

  broadcastEvent('DAILY_CLOSING_SUBMITTED', { closingId, closingDate, totalCollected, expectedSalesAmount });

  res.status(201).json({
    success: true,
    closingId,
    closingDate,
    expectedSalesAmount,
    totalCollected,
    difference: totalCollected - expectedSalesAmount,
    message: 'Daily closing submitted successfully for partner review.'
  });
});

app.get('/api/closings/daily', authenticateToken, (req, res) => {
  const closings = db.prepare(`
    SELECT dc.*, u.name as employee_name, ap.name as approved_by_name
    FROM daily_closings dc
    JOIN users u ON dc.employee_id = u.id
    LEFT JOIN users ap ON dc.approved_by_id = ap.id
    WHERE dc.business_id = ?
    ORDER BY dc.closing_date DESC
  `).all(req.user.businessId);

  res.json(closings);
});

app.get('/api/closings/daily/:id', authenticateToken, (req, res) => {
  const closing = db.prepare(`
    SELECT dc.*, u.name as employee_name, ap.name as approved_by_name, b.name as business_name, b.currency
    FROM daily_closings dc
    JOIN users u ON dc.employee_id = u.id
    LEFT JOIN users ap ON dc.approved_by_id = ap.id
    JOIN businesses b ON dc.business_id = b.id
    WHERE dc.id = ? AND dc.business_id = ?
  `).get(req.params.id, req.user.businessId);

  if (!closing) return res.status(404).json({ error: 'Daily closing record not found' });

  const items = db.prepare(`
    SELECT dci.*, i.name as item_name, i.photo_url, i.unit
    FROM daily_closing_items dci
    JOIN items i ON dci.item_id = i.id
    WHERE dci.closing_id = ?
  `).all(req.params.id);

  res.json({ ...closing, items });
});

app.put('/api/closings/daily/:id/verify', authenticateToken, requireOwner, (req, res) => {
  const { status, remarks } = req.body; // 'approved' or 'rejected'
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }

  db.prepare(`
    UPDATE daily_closings SET
      status = ?, approved_by_id = ?, approval_remarks = ?, approved_at = CURRENT_TIMESTAMP
    WHERE id = ? AND business_id = ?
  `).run(status, req.user.id, remarks || '', req.params.id, req.user.businessId);

  logAudit(req.user.businessId, req.user.id, req.user.name, 'VERIFY_DAILY_CLOSING', `Daily closing ${req.params.id} was ${status}. Remark: ${remarks || 'None'}`);
  pushNotification(req.user.businessId, 'employee', `Daily Closing ${status.toUpperCase()}`, `Partner ${req.user.name} has ${status} your daily closing submission.`);
  broadcastEvent('DAILY_CLOSING_VERIFIED', { id: req.params.id, status });

  res.json({ success: true, message: `Daily closing ${status} successfully.` });
});

// --- WEEKLY CLOSING MODULE (Weekly Account Items) ---
app.get('/api/closings/weekly/calculate-preview', authenticateToken, (req, res) => {
  const { start_date, end_date } = req.query;
  const { businessId } = req.user;

  const now = new Date();
  const defaultEndDate = end_date || now.toISOString().slice(0, 10);
  const weekAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  const defaultStartDate = start_date || weekAgo.toISOString().slice(0, 10);

  // Retrieve items classified as Weekly Account Items
  const weeklyItems = db.prepare(`
    SELECT id, name, photo_url, selling_price, unit, current_stock
    FROM items
    WHERE business_id = ? AND classification = 'weekly' AND status = 'active'
    ORDER BY name ASC
  `).all(businessId);

  const itemsCalculation = weeklyItems.map(item => {
    // Issued quantity for this week range
    const issuedRow = db.prepare(`
      SELECT COALESCE(SUM(iti.quantity), 0) as issued_qty
      FROM issue_transaction_items iti
      JOIN issue_transactions it ON iti.issue_id = it.id
      WHERE it.business_id = ? AND it.issue_date BETWEEN ? AND ? AND iti.item_id = ?
    `).get(businessId, defaultStartDate, defaultEndDate, item.id);

    // Returned quantity for this week range
    const returnedRow = db.prepare(`
      SELECT COALESCE(SUM(ri.quantity), 0) as returned_qty
      FROM return_items ri
      JOIN returns r ON ri.return_id = r.id
      WHERE r.business_id = ? AND r.return_date BETWEEN ? AND ? AND ri.item_id = ?
    `).get(businessId, defaultStartDate, defaultEndDate, item.id);

    const issued = issuedRow.issued_qty;
    const returned = returnedRow.returned_qty;
    const remaining = 0;
    const damaged = 0;
    // Sold = Issued - Returned - Remaining - Damaged
    const sold = Math.max(0, issued - returned - remaining - damaged);
    const expectedValue = sold * item.selling_price;

    return {
      itemId: item.id,
      itemName: item.name,
      photoUrl: item.photo_url,
      unit: item.unit,
      sellingPrice: item.selling_price,
      previousWeekStock: 0,
      issuedQuantity: issued,
      returnedQuantity: returned,
      remainingStock: remaining,
      damagedQuantity: damaged,
      soldQuantity: sold,
      expectedSalesValue: expectedValue
    };
  });

  const totalIssued = itemsCalculation.reduce((acc, it) => acc + it.issuedQuantity, 0);
  const totalReturned = itemsCalculation.reduce((acc, it) => acc + it.returnedQuantity, 0);
  const totalSold = itemsCalculation.reduce((acc, it) => acc + it.soldQuantity, 0);
  const expectedAmount = itemsCalculation.reduce((acc, it) => acc + it.expectedSalesValue, 0);

  // Retrieve approved shop expenses specifically toggled to be included in weekly closing
  const weeklyExpenses = db.prepare(`
    SELECT id, name, category, amount, payment_method, expense_date, paid_by
    FROM expenses
    WHERE business_id = ? 
      AND expense_date BETWEEN ? AND ? 
      AND approval_status = 'approved'
      AND (include_in_weekly_closing = 1 OR include_in_weekly_closing IS NULL)
  `).all(businessId, defaultStartDate, defaultEndDate);

  const totalWeeklyExpenses = weeklyExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Separate expenses not included in weekly calculation
  const separateExpenses = db.prepare(`
    SELECT id, name, category, amount, payment_method, expense_date, paid_by
    FROM expenses
    WHERE business_id = ? 
      AND expense_date BETWEEN ? AND ? 
      AND approval_status = 'approved'
      AND include_in_weekly_closing = 0
  `).all(businessId, defaultStartDate, defaultEndDate);

  const totalSeparateExpenses = separateExpenses.reduce((sum, e) => sum + e.amount, 0);

  res.json({
    weekStartDate: defaultStartDate,
    weekEndDate: defaultEndDate,
    items: itemsCalculation,
    expenses: weeklyExpenses,
    separateExpenses: separateExpenses,
    summary: {
      totalItemsIssued: totalIssued,
      totalItemsReturned: totalReturned,
      totalItemsSold: totalSold,
      expectedSalesAmount: expectedAmount,
      totalWeeklyExpenses: totalWeeklyExpenses,
      totalSeparateExpenses: totalSeparateExpenses,
      netWeeklyPayable: Math.max(0, expectedAmount - totalWeeklyExpenses)
    }
  });
});

app.post('/api/closings/weekly', authenticateToken, (req, res) => {
  const {
    week_start_date, week_end_date, items: closingItems,
    actual_cash, actual_upi, actual_other, employee_remarks, photo_url
  } = req.body;

  const businessId = req.user.businessId;
  const employeeId = req.user.id;

  const cash = parseFloat(actual_cash) || 0;
  const upi = parseFloat(actual_upi) || 0;
  const other = parseFloat(actual_other) || 0;
  const totalCollected = cash + upi + other;

  let totalIssued = 0;
  let totalReturned = 0;
  let totalRemaining = 0;
  let totalDamaged = 0;
  let totalSold = 0;
  let expectedSalesAmount = 0;

  const closingId = 'wc_' + uuidv4();

  const tx = db.transaction(() => {
    for (const it of closingItems) {
      const dbItem = db.prepare('SELECT * FROM items WHERE id = ? AND business_id = ?').get(it.itemId || it.item_id, businessId);
      if (!dbItem) continue;

      const prevStock = parseInt(it.previousWeekStock) || 0;
      const issued = parseInt(it.issuedQuantity) || 0;
      const returned = parseInt(it.returnedQuantity) || 0;
      const remaining = parseInt(it.remainingStock) || 0;
      const damaged = parseInt(it.damagedQuantity) || 0;

      // Weekly Sold = Issued + PrevStock - Returned - Remaining - Damaged
      const sold = Math.max(0, (issued + prevStock) - returned - remaining - damaged);
      const expectedVal = sold * dbItem.selling_price;

      totalIssued += issued;
      totalReturned += returned;
      totalRemaining += remaining;
      totalDamaged += damaged;
      totalSold += sold;
      expectedSalesAmount += expectedVal;

      db.prepare(`
        INSERT INTO weekly_closing_items (
          id, closing_id, item_id, previous_week_stock, issued_quantity,
          returned_quantity, remaining_stock, damaged_quantity, sold_quantity,
          selling_price, expected_sales_value
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'wci_' + uuidv4(), closingId, dbItem.id, prevStock, issued,
        returned, remaining, damaged, sold, dbItem.selling_price, expectedVal
      );
    }

    const difference = totalCollected - expectedSalesAmount;

    db.prepare(`
      INSERT INTO weekly_closings (
        id, business_id, employee_id, week_start_date, week_end_date,
        total_items_issued, total_items_returned, total_remaining_stock, total_damaged_quantity,
        total_items_sold, expected_sales_amount, actual_cash, actual_upi, actual_other,
        total_collected, difference, status, employee_remarks, photo_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?)
    `).run(
      closingId, businessId, employeeId, week_start_date, week_end_date,
      totalIssued, totalReturned, totalRemaining, totalDamaged,
      totalSold, expectedSalesAmount, cash, upi, other,
      totalCollected, difference, employee_remarks || '', photo_url || null
    );
  });

  try {
    tx();
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  logAudit(businessId, req.user.id, req.user.name, 'SUBMIT_WEEKLY_CLOSING', `Submitted weekly closing (${week_start_date} to ${week_end_date}). Difference: INR ${(totalCollected - expectedSalesAmount).toFixed(2)}`);
  pushNotification(businessId, 'owner', 'Weekly Closing Submitted', `${req.user.name} submitted the weekly closing report for all Weekly Account Items.`);
  broadcastEvent('WEEKLY_CLOSING_SUBMITTED', { closingId });

  res.status(201).json({
    success: true,
    closingId,
    expectedSalesAmount,
    totalCollected,
    difference: totalCollected - expectedSalesAmount,
    message: 'Weekly closing submitted successfully.'
  });
});

app.get('/api/closings/weekly', authenticateToken, (req, res) => {
  const closings = db.prepare(`
    SELECT wc.*, u.name as employee_name, ap.name as approved_by_name
    FROM weekly_closings wc
    JOIN users u ON wc.employee_id = u.id
    LEFT JOIN users ap ON wc.approved_by_id = ap.id
    WHERE wc.business_id = ?
    ORDER BY wc.week_end_date DESC
  `).all(req.user.businessId);

  res.json(closings);
});

app.get('/api/closings/weekly/:id', authenticateToken, (req, res) => {
  const closing = db.prepare(`
    SELECT wc.*, u.name as employee_name, ap.name as approved_by_name, b.name as business_name, b.currency
    FROM weekly_closings wc
    JOIN users u ON wc.employee_id = u.id
    LEFT JOIN users ap ON wc.approved_by_id = ap.id
    JOIN businesses b ON wc.business_id = b.id
    WHERE wc.id = ? AND wc.business_id = ?
  `).get(req.params.id, req.user.businessId);

  if (!closing) return res.status(404).json({ error: 'Weekly closing record not found' });

  const items = db.prepare(`
    SELECT wci.*, i.name as item_name, i.photo_url, i.unit
    FROM weekly_closing_items wci
    JOIN items i ON wci.item_id = i.id
    WHERE wci.closing_id = ?
  `).all(req.params.id);

  res.json({ ...closing, items });
});

app.put('/api/closings/weekly/:id/verify', authenticateToken, requireOwner, (req, res) => {
  const { status, remarks } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }

  db.prepare(`
    UPDATE weekly_closings SET
      status = ?, approved_by_id = ?, approval_remarks = ?, approved_at = CURRENT_TIMESTAMP
    WHERE id = ? AND business_id = ?
  `).run(status, req.user.id, remarks || '', req.params.id, req.user.businessId);

  logAudit(req.user.businessId, req.user.id, req.user.name, 'VERIFY_WEEKLY_CLOSING', `Weekly closing ${req.params.id} was ${status}.`);
  pushNotification(req.user.businessId, 'employee', `Weekly Closing ${status.toUpperCase()}`, `Partner ${req.user.name} has ${status} your weekly closing submission.`);
  broadcastEvent('WEEKLY_CLOSING_VERIFIED', { id: req.params.id, status });

  res.json({ success: true, message: `Weekly closing ${status} successfully.` });
});

// --- PARTNERS & EMPLOYEES MANAGEMENT ---
app.get('/api/users/partners', authenticateToken, requireOwner, (req, res) => {
  const partners = db.prepare(`
    SELECT u.id, u.name, u.email, u.username, u.role, u.phone, u.profit_share, u.status, u.created_at,
      COALESCE((SELECT SUM(amount) FROM partner_accounts WHERE partner_id = u.id AND type = 'contribution'), 0) as total_invested,
      COALESCE((SELECT SUM(amount) FROM partner_accounts WHERE partner_id = u.id AND type = 'withdrawal'), 0) as total_withdrawn
    FROM users u
    WHERE u.business_id = ? AND u.role = 'owner'
    ORDER BY u.name ASC
  `).all(req.user.businessId);

  res.json(partners);
});

app.post('/api/users/partners', authenticateToken, requireOwner, (req, res) => {
  const { name, email, username, password, phone, profit_share } = req.body;
  if (!name || !email || !username || !password) {
    return res.status(400).json({ error: 'Name, email, username, and password are required' });
  }

  const id = 'user_partner_' + uuidv4().slice(0, 8);
  const passwordHash = bcrypt.hashSync(password, 10);
  const share = parseFloat(profit_share) || 0;

  try {
    db.prepare(`
      INSERT INTO users (id, business_id, name, email, username, password_hash, role, phone, profit_share, status)
      VALUES (?, ?, ?, ?, ?, ?, 'owner', ?, ?, 'active')
    `).run(id, req.user.businessId, name, email, username, passwordHash, phone || '', share);
  } catch (err) {
    return res.status(400).json({ error: 'Username or email already in use.' });
  }

  logAudit(req.user.businessId, req.user.id, req.user.name, 'ADD_PARTNER', `Added partner ${name} with ${share}% profit share.`);
  res.status(201).json({ id, name, username, profit_share: share });
});

// --- PARTNER INVITATION CODE GENERATION (WITH LIMITS) ---
app.get('/api/partners/invites', authenticateToken, requireOwner, (req, res) => {
  const invites = db.prepare(`
    SELECT pi.*, u.name as created_by_name
    FROM partner_invites pi
    JOIN users u ON pi.created_by_id = u.id
    WHERE pi.business_id = ?
    ORDER BY pi.created_at DESC
  `).all(req.user.businessId);

  res.json(invites);
});

app.post('/api/partners/invites', authenticateToken, requireOwner, (req, res) => {
  const { custom_code, default_profit_share, max_uses } = req.body;
  const rawCode = custom_code ? custom_code.trim().toUpperCase() : ('PARTNER-' + Math.random().toString(36).substring(2, 7).toUpperCase());
  const maxLimit = parseInt(max_uses) > 0 ? parseInt(max_uses) : 1; // default 1 use limit
  const share = parseFloat(default_profit_share) || 0.0;
  const id = 'pi_' + uuidv4();

  try {
    db.prepare(`
      INSERT INTO partner_invites (id, business_id, code, default_profit_share, max_uses, used_count, created_by_id, status)
      VALUES (?, ?, ?, ?, ?, 0, ?, 'active')
    `).run(id, req.user.businessId, rawCode, share, maxLimit, req.user.id);
  } catch (err) {
    return res.status(400).json({ error: 'This invitation code is already taken. Please pick another code.' });
  }

  logAudit(req.user.businessId, req.user.id, req.user.name, 'GENERATE_PARTNER_CODE', `Generated partner invite code ${rawCode} with limit of ${maxLimit} uses.`);
  res.status(201).json({ id, code: rawCode, max_uses: maxLimit, default_profit_share: share });
});

app.put('/api/partners/invites/:id/revoke', authenticateToken, requireOwner, (req, res) => {
  db.prepare(`
    UPDATE partner_invites SET status = 'revoked' WHERE id = ? AND business_id = ?
  `).run(req.params.id, req.user.businessId);

  logAudit(req.user.businessId, req.user.id, req.user.name, 'REVOKE_PARTNER_CODE', `Revoked partner invite code ${req.params.id}`);
  res.json({ success: true, message: 'Invite code revoked' });
});

app.get('/api/users/employees', authenticateToken, requireOwner, (req, res) => {
  const employees = db.prepare(`
    SELECT id, name, email, username, phone, status, created_at
    FROM users
    WHERE business_id = ? AND role = 'employee'
    ORDER BY name ASC
  `).all(req.user.businessId);

  res.json(employees);
});

app.post('/api/users/employees', authenticateToken, requireOwner, (req, res) => {
  const { name, email, username, password, phone } = req.body;
  if (!name || !username || !password) {
    return res.status(400).json({ error: 'Name, username, and password are required' });
  }

  const id = 'user_emp_' + uuidv4().slice(0, 8);
  const emailAddr = email || `${username}@villagesnacks.com`;
  const passwordHash = bcrypt.hashSync(password, 10);

  try {
    db.prepare(`
      INSERT INTO users (id, business_id, name, email, username, password_hash, role, phone, profit_share, status)
      VALUES (?, ?, ?, ?, ?, ?, 'employee', ?, 0.0, 'active')
    `).run(id, req.user.businessId, name, emailAddr, username, passwordHash, phone || '');
  } catch (err) {
    return res.status(400).json({ error: 'Username or email already in use.' });
  }

  logAudit(req.user.businessId, req.user.id, req.user.name, 'ADD_EMPLOYEE', `Added employee ${name}`);
  res.status(201).json({ id, name, username });
});

// Partner Accounting - Capital Contribution / Withdrawal
app.post('/api/partners/accounts', authenticateToken, requireOwner, (req, res) => {
  const { partner_id, type, amount, date, notes } = req.body;
  const amt = parseFloat(amount);
  if (!partner_id || !type || isNaN(amt) || amt <= 0) {
    return res.status(400).json({ error: 'Valid partner, transaction type, and amount are required' });
  }

  const id = 'pa_' + uuidv4();
  const txDate = date || new Date().toISOString().slice(0, 10);

  db.prepare(`
    INSERT INTO partner_accounts (id, business_id, partner_id, type, amount, date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user.businessId, partner_id, type, amt, txDate, notes || '');

  logAudit(req.user.businessId, req.user.id, req.user.name, 'PARTNER_ACCOUNT_ENTRY', `Recorded ${type} of INR ${amt} for partner ${partner_id}`);
  res.status(201).json({ id, message: 'Partner transaction recorded' });
});

// --- AUDIT LOGS ---
app.get('/api/audit-logs', authenticateToken, requireOwner, (req, res) => {
  const logs = db.prepare(`
    SELECT * FROM audit_logs
    WHERE business_id = ?
    ORDER BY created_at DESC LIMIT 200
  `).all(req.user.businessId);

  res.json(logs);
});

// --- NOTIFICATIONS ---
app.get('/api/notifications', authenticateToken, (req, res) => {
  const { role, businessId } = req.user;
  const notifs = db.prepare(`
    SELECT * FROM notifications
    WHERE business_id = ? AND (target_role = ? OR target_role = 'all' OR target_role IS NULL)
    ORDER BY created_at DESC LIMIT 50
  `).all(businessId, role);

  res.json(notifs);
});

app.put('/api/notifications/:id/read', authenticateToken, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND business_id = ?').run(req.params.id, req.user.businessId);
  res.json({ success: true });
});

// --- SETTINGS ---
app.get('/api/settings', authenticateToken, (req, res) => {
  const business = db.prepare('SELECT * FROM businesses WHERE id = ?').get(req.user.businessId);
  res.json(business);
});

app.put('/api/settings', authenticateToken, requireOwner, (req, res) => {
  const { name, tagline, address, phone, reconciliation_mode, weekly_closing_day } = req.body;

  db.prepare(`
    UPDATE businesses SET
      name = ?, tagline = ?, address = ?, phone = ?,
      reconciliation_mode = ?, weekly_closing_day = ?
    WHERE id = ?
  `).run(name, tagline, address, phone, reconciliation_mode || 'sold_quantity', weekly_closing_day || 'Sunday', req.user.businessId);

  logAudit(req.user.businessId, req.user.id, req.user.name, 'UPDATE_SETTINGS', `Updated shop settings & reconciliation mode: ${reconciliation_mode}`);
  broadcastEvent('SETTINGS_UPDATED', { reconciliation_mode });
  res.json({ success: true, message: 'Settings saved successfully' });
});

// --- STOCK MOVEMENTS HISTORY ---
app.get('/api/stock/movements', authenticateToken, (req, res) => {
  const movements = db.prepare(`
    SELECT sm.*, i.name as item_name, i.unit, u.name as user_name
    FROM stock_movements sm
    JOIN items i ON sm.item_id = i.id
    JOIN users u ON sm.user_id = u.id
    WHERE sm.business_id = ?
    ORDER BY sm.created_at DESC LIMIT 150
  `).all(req.user.businessId);

  res.json(movements);
});

// 24/7 Keep-Alive & Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    service: 'Village Snacks Shop 24/7'
  });
});

// Serve frontend build in production
const clientDist = path.join(__dirname, 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      res.sendFile(path.join(clientDist, 'index.html'));
    } else {
      next();
    }
  });
}

// Start Server
server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`Village Snacks Shop Management Server running on port ${PORT}`);
  console.log(`HTTP API: http://localhost:${PORT}`);
  console.log(`WebSocket Server: ws://localhost:${PORT}`);
  console.log(`====================================================`);

  // Zero-Sleep Keep-Alive: Ping itself every 10 minutes when running on Render
  const liveUrl = process.env.RENDER_EXTERNAL_URL || 'https://familybusiness.onrender.com';
  if (process.env.NODE_ENV === 'production' || process.env.RENDER) {
    console.log(`[Keep-Alive] 24/7 self-pinger initialized for ${liveUrl}`);
    setInterval(async () => {
      try {
        const pingEndpoint = `${liveUrl}/api/health`;
        const res = await fetch(pingEndpoint);
        if (res.ok) {
          console.log(`[Keep-Alive] Self-ping successful at ${new Date().toISOString()}`);
        }
      } catch (err) {
        console.warn(`[Keep-Alive] Self-ping failed:`, err.message);
      }
    }, 10 * 60 * 1000); // 10 minutes
  }
});
