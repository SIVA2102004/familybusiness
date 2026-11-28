import React, { useState } from 'react';
import { 
  Trash2, 
  Plus, 
  Minus, 
  CheckCircle, 
  ShoppingCart, 
  AlertCircle,
  Truck,
  FileCheck,
  Search,
  Package
} from 'lucide-react';
import { IssueCartItem, Item } from '../types';
import { apiRequest } from '../services/api';

interface IssueCartViewProps {
  cart: IssueCartItem[];
  availableItems: Item[];
  onUpdateQuantity: (itemId: string, newQty: number) => void;
  onRemoveItem: (itemId: string) => void;
  onClearCart: () => void;
  onIssueSuccess: (issueReceipt: any) => void;
}

export const IssueCartView: React.FC<IssueCartViewProps> = ({
  cart,
  availableItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onIssueSuccess
}) => {
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassification, setSelectedClassification] = useState<string>('all');

  const totalQuantity = cart.reduce((acc, ci) => acc + ci.quantity, 0);
  const totalEstimatedValue = cart.reduce((acc, ci) => acc + (ci.quantity * ci.item.selling_price), 0);

  const handleConfirmIssue = async () => {
    if (cart.length === 0) {
      alert('Cart is empty. Please add items to issue.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: cart.map(ci => ({
          item_id: ci.item.id,
          quantity: ci.quantity
        })),
        remarks
      };

      const res = await apiRequest('/issues', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      // Prepare receipt payload for display
      const receiptData = {
        title: 'Stock Handover & Distribution Voucher',
        receiptNumber: res.transactionRef,
        date: new Date().toISOString(),
        employeeName: 'Shop Attendant',
        items: cart.map(ci => ({
          name: ci.item.name,
          quantity: ci.quantity,
          price: ci.item.selling_price,
          total: ci.quantity * ci.item.selling_price,
          unit: ci.item.unit
        })),
        subtotal: totalEstimatedValue,
        totalAmount: totalEstimatedValue,
        remarks: remarks || 'Stock transferred to sales counter'
      };

      onClearCart();
      onIssueSuccess(receiptData);
    } catch (err: any) {
      alert(err.message || 'Error creating issue transaction');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter items for visual card display
  const filteredAvailable = availableItems.filter(it => {
    const matchesSearch = it.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = selectedClassification === 'all' || it.classification === selectedClassification;
    return matchesSearch && matchesClass;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 flex items-start gap-3">
        <Truck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Item Issue / Distribution Principle:</span>
          <p className="mt-0.5">
            Select items from the cards below to hand over to the counter employee for daily or weekly selling. 
            <strong> An issue is NOT counted as a sale.</strong> At closing, returned items are deducted to calculate actual net sales.
          </p>
        </div>
      </div>

      {/* Visual Item Cards Section for 1-Click Adding to Issue Cart */}
      <div className="space-y-4">
        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search items to issue..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedClassification}
              onChange={(e) => setSelectedClassification(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
            >
              <option value="all">All Classifications</option>
              <option value="important_daily">Important Daily Items</option>
              <option value="weekly">Weekly Account Items</option>
            </select>
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredAvailable.map(item => {
            const isOutOfStock = item.current_stock <= 0;
            const isLowStock = item.current_stock <= item.stock_threshold && item.current_stock > 0;
            const inCart = cart.find(ci => ci.item.id === item.id);

            return (
              <div 
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all overflow-hidden flex flex-col group"
              >
                {/* Photo */}
                <div className="h-40 bg-slate-100 relative overflow-hidden">
                  <img
                    src={item.photo_url || 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=500&auto=format&fit=crop&q=60'}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {/* Badges */}
                  <div className="absolute top-2.5 left-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs uppercase tracking-wider ${
                      item.classification === 'important_daily'
                        ? 'bg-purple-600 text-white'
                        : 'bg-blue-600 text-white'
                    }`}>
                      {item.classification === 'important_daily' ? 'Important Daily' : 'Weekly Account'}
                    </span>
                  </div>

                  <div className="absolute top-2.5 right-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                      isOutOfStock
                        ? 'bg-rose-500 text-white'
                        : isLowStock
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-500 text-white'
                    }`}>
                      {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock'}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">
                      {item.category_name || 'Snacks & Items'}
                    </div>
                    <h4 className="font-bold text-slate-800 text-sm mt-0.5 line-clamp-1" title={item.name}>
                      {item.name}
                    </h4>
                  </div>

                  {/* Pricing & Stock */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <div className="text-slate-400 text-[10px]">Selling Price</div>
                      <div className="text-base font-bold text-slate-900">₹{item.selling_price.toFixed(2)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-400 text-[10px]">Available</div>
                      <div className={`font-bold ${isOutOfStock ? 'text-rose-600' : 'text-slate-800'}`}>
                        {item.current_stock} <span className="text-[10px] font-normal text-slate-400">{item.unit}</span>
                      </div>
                    </div>
                  </div>

                  {/* Add to Issue Cart Button */}
                  <button
                    onClick={() => {
                      const currentQty = inCart ? inCart.quantity : 0;
                      onUpdateQuantity(item.id, currentQty + 1);
                      // Smooth scroll to cart summary so user clearly sees the item added
                      const el = document.getElementById('cart-summary-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    disabled={isOutOfStock}
                    className={`w-full py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs ${
                      inCart
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:cursor-not-allowed text-white'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    {inCart ? `In Cart (${inCart.quantity} ${item.unit}) - Click to Add More` : '+ Add to Issue Cart'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cart Summary & Handover Voucher Creation */}
      <div id="cart-summary-section" className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden scroll-mt-6">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-amber-500" />
            <div>
              <h3 className="font-bold text-slate-800 text-sm">
                Selected Stock for Handover ({cart.length} items)
              </h3>
              <p className="text-xs text-slate-400">Review quantities before generating issue voucher</p>
            </div>
          </div>

          {cart.length > 0 && (
            <button
              onClick={onClearCart}
              className="text-xs text-rose-500 hover:text-rose-700 px-3 py-1.5 rounded-xl border border-rose-100 hover:bg-rose-50 cursor-pointer"
            >
              Clear Cart
            </button>
          )}
        </div>

        {/* Selected Cart Items */}
        <div className="divide-y divide-slate-100">
          {cart.length === 0 ? (
            <div className="p-8 text-center text-slate-400 space-y-1.5">
              <ShoppingCart className="w-8 h-8 mx-auto text-slate-300" />
              <div className="text-sm font-medium">Issue cart is currently empty.</div>
              <div className="text-xs">Click <strong>"+ Add to Issue Cart"</strong> on any item card above.</div>
            </div>
          ) : (
            cart.map(ci => {
              const lineTotal = ci.quantity * ci.item.selling_price;
              const maxStock = ci.item.current_stock;

              return (
                <div key={ci.item.id} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <img
                      src={ci.item.photo_url || 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=500&auto=format&fit=crop&q=60'}
                      alt={ci.item.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{ci.item.name}</h4>
                      <div className="text-xs text-slate-500">
                        ₹{ci.item.selling_price.toFixed(2)} each | Godown Available: {maxStock} {ci.item.unit}
                      </div>
                    </div>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center justify-between w-full sm:w-auto gap-4">
                    <div className="flex items-center border border-slate-200 rounded-xl bg-white shadow-2xs overflow-hidden">
                      <button
                        onClick={() => onUpdateQuantity(ci.item.id, Math.max(1, ci.quantity - 1))}
                        className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={maxStock}
                        value={ci.quantity}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 1;
                          onUpdateQuantity(ci.item.id, Math.min(maxStock, Math.max(1, val)));
                        }}
                        className="w-14 text-center font-bold text-xs py-1 border-x border-slate-200 focus:outline-hidden"
                      />
                      <button
                        onClick={() => onUpdateQuantity(ci.item.id, Math.min(maxStock, ci.quantity + 1))}
                        className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[90px]">
                      <div className="text-sm font-bold text-slate-900">₹{lineTotal.toFixed(2)}</div>
                      <div className="text-[10px] text-slate-400">Total Value</div>
                    </div>

                    <button
                      onClick={() => onRemoveItem(ci.item.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Voucher Submission */}
        {cart.length > 0 && (
          <div className="p-5 bg-slate-50 border-t border-slate-200 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Remarks / Purpose</label>
              <input
                type="text"
                placeholder="e.g. Morning counter stock distribution..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
              <div className="text-xs space-y-1 w-full sm:w-auto">
                <div>Total Quantity to Handover: <strong className="text-slate-800 font-bold">{totalQuantity} units</strong></div>
                <div>Estimated Selling Value: <strong className="text-amber-600 text-sm font-bold">₹{totalEstimatedValue.toFixed(2)}</strong></div>
              </div>

              <button
                onClick={handleConfirmIssue}
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <FileCheck className="w-4 h-4" />
                {submitting ? 'Generating Voucher...' : 'SUBMIT ISSUE TRANSACTION & PRINT VOUCHER'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
