import React, { useState } from 'react';
import { 
  Trash2, 
  Plus, 
  Minus, 
  CheckCircle, 
  ShoppingCart, 
  AlertCircle,
  Truck,
  FileCheck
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
  const [selectedAddId, setSelectedAddId] = useState('');

  const totalQuantity = cart.reduce((acc, ci) => acc + ci.quantity, 0);
  const totalEstimatedValue = cart.reduce((acc, ci) => acc + (ci.quantity * ci.item.selling_price), 0);

  const handleAddItemFromDropdown = (id: string) => {
    if (!id) return;
    const it = availableItems.find(x => x.id === id);
    if (it) {
      onUpdateQuantity(it.id, 1);
      setSelectedAddId('');
    }
  };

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

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner Notice */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-800 flex items-start gap-3">
        <Truck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Item Issue / Distribution Principle:</span>
          <p className="mt-0.5">
            Items added to this cart represent stock physically handed to the employee for shop operation. 
            <strong> An issue is NOT counted as a sale.</strong> At the end of the shift, unsold or returned items are recorded, and net sold quantities are computed in the Daily or Weekly closing.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Header Bar */}
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-amber-500" />
              Stock Issue Cart ({cart.length} distinct items)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Configure stock handed over to employee</p>
          </div>

          {/* Quick Item Picker */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={selectedAddId}
              onChange={(e) => handleAddItemFromDropdown(e.target.value)}
              className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
            >
              <option value="">+ Add More Items...</option>
              {availableItems.filter(it => it.current_stock > 0).map(it => (
                <option key={it.id} value={it.id}>
                  {it.name} (Stock: {it.current_stock})
                </option>
              ))}
            </select>

            {cart.length > 0 && (
              <button
                onClick={onClearCart}
                className="text-xs text-rose-500 hover:text-rose-700 px-3 py-2 rounded-xl border border-rose-100 hover:bg-rose-50 cursor-pointer"
              >
                Clear Cart
              </button>
            )}
          </div>
        </div>

        {/* Cart Item Rows */}
        <div className="divide-y divide-slate-100">
          {cart.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <ShoppingCart className="w-10 h-10 mx-auto text-slate-300" />
              <div className="text-sm font-medium">Your issue cart is currently empty.</div>
              <div className="text-xs">Select items from the Inventory or use the dropdown above.</div>
            </div>
          ) : (
            cart.map(ci => {
              const lineTotal = ci.quantity * ci.item.selling_price;
              const maxStock = ci.item.current_stock;

              return (
                <div key={ci.item.id} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-3.5">
                    <img
                      src={ci.item.photo_url || 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=500&auto=format&fit=crop&q=60'}
                      alt={ci.item.name}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        ci.item.classification === 'important_daily' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {ci.item.classification === 'important_daily' ? 'Important Daily' : 'Weekly Account'}
                      </span>
                      <h4 className="font-bold text-slate-800 text-sm mt-1">{ci.item.name}</h4>
                      <div className="text-xs text-slate-500">
                        Selling Price: <strong className="text-slate-700">₹{ci.item.selling_price.toFixed(2)}</strong> | Available in Godown: {maxStock} {ci.item.unit}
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
                      <div className="text-[10px] text-slate-400">Estimated value</div>
                    </div>

                    <button
                      onClick={() => onRemoveItem(ci.item.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Remove from cart"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Cart Summary & Handover Confirmation */}
        {cart.length > 0 && (
          <div className="p-6 bg-slate-50 border-t border-slate-200 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Handover Notes / Remarks</label>
              <input
                type="text"
                placeholder="e.g. Morning distribution for counter opening, festive rush..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <div className="text-xs space-y-1 w-full sm:w-auto">
                <div>Total Items in Batch: <strong className="text-slate-800">{cart.length} distinct</strong></div>
                <div>Total Quantity: <strong className="text-slate-800">{totalQuantity} units</strong></div>
                <div className="text-sm">Total Estimated Selling Value: <strong className="text-amber-600 text-base font-bold">₹{totalEstimatedValue.toFixed(2)}</strong></div>
              </div>

              <button
                onClick={handleConfirmIssue}
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <FileCheck className="w-4 h-4" />
                {submitting ? 'Processing Handover...' : 'SUBMIT ITEM ISSUE TRANSACTION'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
