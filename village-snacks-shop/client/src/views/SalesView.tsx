import React, { useState } from 'react';
import { 
  ShoppingCart, 
  Plus, 
  Trash2, 
  CreditCard, 
  Percent, 
  User, 
  Phone, 
  Receipt, 
  CheckCircle,
  FileCheck
} from 'lucide-react';
import { Item } from '../types';
import { apiRequest } from '../services/api';

interface SalesViewProps {
  items: Item[];
  isOwner: boolean;
  onRefresh: () => void;
  onSaleCompleted: (receiptData: any) => void;
}

export const SalesView: React.FC<SalesViewProps> = ({ items, isOwner, onRefresh, onSaleCompleted }) => {
  const [selectedItemId, setSelectedItemId] = useState('');
  const [cartItems, setCartItems] = useState<Array<{ item: Item; quantity: number }>>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card' | 'other'>('cash');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const addItemToSale = (item: Item) => {
    const existing = cartItems.find(ci => ci.item.id === item.id);
    if (existing) {
      setCartItems(cartItems.map(ci => ci.item.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci));
    } else {
      setCartItems([...cartItems, { item, quantity: 1 }]);
    }
  };

  const updateQuantity = (itemId: string, qty: number) => {
    if (qty <= 0) {
      setCartItems(cartItems.filter(ci => ci.item.id !== itemId));
    } else {
      setCartItems(cartItems.map(ci => ci.item.id === itemId ? { ...ci, quantity: qty } : ci));
    }
  };

  const removeItem = (itemId: string) => {
    setCartItems(cartItems.filter(ci => ci.item.id !== itemId));
  };

  const subtotal = cartItems.reduce((acc, ci) => acc + (ci.quantity * ci.item.selling_price), 0);
  const discountVal = parseFloat(discount) || 0;
  const netTotal = Math.max(0, subtotal - discountVal);

  const handleSubmitSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      alert('Sale cart is empty.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: cartItems.map(ci => ({
          item_id: ci.item.id,
          quantity: ci.quantity,
          unit_price: ci.item.selling_price
        })),
        customer_name: customerName,
        customer_phone: customerPhone,
        discount: discountVal,
        payment_method: paymentMethod,
        remarks
      };

      const res = await apiRequest('/sales', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      const receipt = {
        title: 'Customer Sales Memo / Tax Invoice',
        receiptNumber: res.receiptNo,
        date: new Date().toISOString(),
        employeeName: 'Store Cashier',
        items: cartItems.map(ci => ({
          name: ci.item.name,
          quantity: ci.quantity,
          price: ci.item.selling_price,
          total: ci.quantity * ci.item.selling_price,
          unit: ci.item.unit
        })),
        subtotal,
        discount: discountVal,
        totalAmount: netTotal,
        paymentMethod,
        remarks: customerName ? `Customer: ${customerName} (${customerPhone || 'N/A'})` : remarks
      };

      setCartItems([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount('0');
      setRemarks('');
      onRefresh();
      onSaleCompleted(receipt);
    } catch (err: any) {
      alert(err.message || 'Error recording sale');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Item selection grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-amber-500" />
              Counter POS - Tap Snack to Add to Bill
            </h3>
            <span className="text-xs text-slate-400">{items.length} items available</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {items.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => addItemToSale(item)}
                className="p-3 bg-white hover:bg-amber-50/50 rounded-2xl border border-slate-200 shadow-2xs text-left transition-all cursor-pointer flex flex-col justify-between h-36 group"
              >
                <div>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase">
                    {item.classification === 'important_daily' ? 'Daily Important' : 'Weekly'}
                  </span>
                  <div className="font-bold text-xs text-slate-800 mt-1 line-clamp-2 group-hover:text-amber-600 transition-colors">
                    {item.name}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">₹{item.selling_price.toFixed(2)}</span>
                  <span className="text-[10px] text-slate-400">Stock: {item.current_stock}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Col: Current Bill & Checkout */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs flex flex-col justify-between h-fit space-y-5">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600" />
                Current Counter Bill
              </h3>
              <span className="text-xs font-semibold text-slate-500">{cartItems.length} items</span>
            </div>

            {/* Bill Line Items */}
            <div className="mt-3 divide-y divide-slate-100 max-h-56 overflow-y-auto">
              {cartItems.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  Click any snack on the left to add to bill.
                </div>
              ) : (
                cartItems.map(ci => (
                  <div key={ci.item.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="flex-1 pr-2">
                      <div className="font-semibold text-slate-800 line-clamp-1">{ci.item.name}</div>
                      <div className="text-[10px] text-slate-400">₹{ci.item.selling_price.toFixed(2)} each</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        value={ci.quantity}
                        onChange={(e) => updateQuantity(ci.item.id, parseInt(e.target.value) || 1)}
                        className="w-12 text-center py-1 border border-slate-200 rounded-lg text-xs font-bold"
                      />
                      <div className="w-16 text-right font-bold text-slate-900">
                        ₹{(ci.quantity * ci.item.selling_price).toFixed(2)}
                      </div>
                      <button
                        onClick={() => removeItem(ci.item.id)}
                        className="text-slate-300 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Checkout Controls */}
          <form onSubmit={handleSubmitSale} className="space-y-3 pt-3 border-t border-slate-200 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Customer (Optional)</label>
                <input
                  type="text"
                  placeholder="Name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Mobile</label>
                <input
                  type="tel"
                  placeholder="Phone No"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl font-medium"
                >
                  <option value="cash">Physical Cash</option>
                  <option value="upi">UPI / QR Code</option>
                  <option value="card">Debit/Credit Card</option>
                  <option value="other">Credit / Other</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Discount (INR)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            {/* Total Calculation Display */}
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-1">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discountVal > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount:</span>
                  <span>- ₹{discountVal.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base text-slate-900 pt-1 border-t border-amber-200">
                <span>Payable Amount:</span>
                <span className="text-amber-700">₹{netTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || cartItems.length === 0}
              className="w-full py-3 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <FileCheck className="w-4 h-4" />
              {submitting ? 'Generating Receipt...' : 'COMPLETE SALE & PRINT SLIP'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
