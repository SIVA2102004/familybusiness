// src/types/index.ts - Core types for Village Snacks Shop System

export type UserRole = 'owner' | 'employee';

export interface User {
  id: string;
  name: string;
  email: string;
  username: string;
  role: UserRole;
  businessId: string;
  businessName: string;
  profitShare?: number;
  reconciliationMode: 'sold_quantity' | 'full_stock';
  currency: string;
  weeklyClosingDay: string;
  phone?: string;
  address?: string;
}

export type ItemClassification = 'important_daily' | 'weekly' | 'other';

export interface Item {
  id: string;
  business_id: string;
  category_id?: string;
  category_name?: string;
  name: string;
  photo_url?: string;
  barcode?: string;
  description?: string;
  purchase_price: number;
  selling_price: number;
  initial_stock: number;
  current_stock: number;
  unit: string;
  pieces_per_packet?: number;
  stock_threshold: number;
  supplier_name?: string;
  classification: ItemClassification;
  status: 'active' | 'inactive';
}

export interface Category {
  id: string;
  business_id: string;
  name: string;
  description?: string;
}

export interface IssueCartItem {
  item: Item;
  quantity: number;
}

export interface IssueTransaction {
  id: string;
  transaction_ref: string;
  issue_date: string;
  employee_name: string;
  issued_by_name?: string;
  total_items: number;
  total_quantity: number;
  total_estimated_value: number;
  remarks?: string;
  created_at: string;
  items?: Array<{
    item_id: string;
    item_name: string;
    photo_url?: string;
    quantity: number;
    selling_price_at_issue: number;
    returned_quantity: number;
    unit: string;
  }>;
}

export interface ReturnRecord {
  id: string;
  return_date: string;
  employee_name: string;
  transaction_ref?: string;
  remarks?: string;
  status: string;
  created_at: string;
  items?: Array<{
    item_id: string;
    item_name: string;
    quantity: number;
    reason?: string;
    selling_price: number;
  }>;
}

export interface SaleRecord {
  id: string;
  receipt_no: string;
  sale_date: string;
  customer_name?: string;
  customer_phone?: string;
  subtotal: number;
  discount: number;
  total_amount: number;
  payment_method: 'cash' | 'upi' | 'card' | 'other';
  remarks?: string;
  employee_name: string;
  items?: Array<{
    item_name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    unit: string;
  }>;
}

export interface ExpenseRecord {
  id: string;
  name: string;
  category: string;
  amount: number;
  payment_method: string;
  expense_date: string;
  paid_by?: string;
  description?: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  approved_by_name?: string;
  bill_photo_url?: string;
  include_in_weekly_closing: number; // 1 = included in weekly closing, 0 = kept separate
  recorded_by_name: string;
}

export interface DailyClosingItem {
  itemId: string;
  itemName: string;
  photoUrl?: string;
  unit: string;
  sellingPrice: number;
  issuedQuantity: number;
  returnedQuantity: number;
  netAccountedQuantity: number;
  remainingStock: number;
  damagedQuantity: number;
  soldQuantity: number;
  expectedSalesValue: number;
}

export interface DailyClosing {
  id: string;
  closing_date: string;
  employee_name: string;
  reconciliation_mode: string;
  total_items_issued: number;
  total_items_returned: number;
  total_items_sold: number;
  expected_sales_amount: number;
  actual_cash: number;
  actual_upi: number;
  actual_other: number;
  total_collected: number;
  difference: number;
  status: 'submitted' | 'approved' | 'rejected';
  employee_remarks?: string;
  approval_remarks?: string;
  approved_by_name?: string;
  items?: DailyClosingItem[];
}

export interface WeeklyClosingItem {
  itemId: string;
  itemName: string;
  photoUrl?: string;
  unit: string;
  sellingPrice: number;
  previousWeekStock: number;
  issuedQuantity: number;
  returnedQuantity: number;
  remainingStock: number;
  damagedQuantity: number;
  soldQuantity: number;
  expectedSalesValue: number;
}

export interface WeeklyClosing {
  id: string;
  week_start_date: string;
  week_end_date: string;
  employee_name: string;
  total_items_issued: number;
  total_items_returned: number;
  total_remaining_stock: number;
  total_damaged_quantity: number;
  total_items_sold: number;
  expected_sales_amount: number;
  actual_cash: number;
  actual_upi: number;
  actual_other: number;
  total_collected: number;
  difference: number;
  status: 'submitted' | 'approved' | 'rejected';
  employee_remarks?: string;
  approval_remarks?: string;
  items?: WeeklyClosingItem[];
}

export interface Partner {
  id: string;
  name: string;
  email: string;
  username: string;
  phone?: string;
  profit_share: number;
  status: string;
  total_invested: number;
  total_withdrawn: number;
}

export interface AuditLog {
  id: string;
  user_name: string;
  action: string;
  details: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'danger';
  is_read: number;
  created_at: string;
}
