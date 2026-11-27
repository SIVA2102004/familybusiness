import React, { useState, useEffect } from 'react';
import { 
  RotateCcw, 
  Search, 
  CheckCircle, 
  AlertCircle, 
  Calendar, 
  ArrowRight,
  ShieldAlert,
  FileCheck
} from 'lucide-react';
import { Item } from '../types';
import { apiRequest } from '../services/api';

interface ReturnsViewProps {
  items: Item[];
  isOwner: boolean;
  onRefresh: () => void;
}

export const ReturnsView: React.FC<ReturnsViewProps> = ({ items, isOwner, onRefresh }) => {
  const [returnHistory, setReturnHistory] = useState<any[]>([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [returnQty, setReturnQty] = useState('');
  const [reason, setReason] = useState('Unsold counter stock returned to godown');
  const [submitting, setSubmitting] = useState(false);

  const fetchReturns = async () => {
    try {
      const data = await apiRequest('/returns');
      setReturnHistory(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, []);

  const handleProcessReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(returnQty);
    if (!selectedItemId || isNaN(qty) || qty <= 0) {
      alert('Please select an item and enter a valid return quantity');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/returns', {
        method: 'POST',
        body: JSON.stringify({
          return_items: [
            {
              item_id: selectedItemId,
              quantity: qty,
              reason
            }
          ],
          remarks: reason
        })
      });

      setSelectedItemId('');
      setReturnQty('');
      fetchReturns();
      onRefresh();
      alert('Return successfully recorded and deducted for closing calculation.');
    } catch (err: any) {
      alert(err.message || 'Error recording return');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedItem = items.find(it => it.id === selectedItemId);

  return (
    <div className="space-y-6">
      {/* Top Header / Policy Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-xs text-blue-900 flex items-start gap-3">
        <RotateCcw className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Important Items Return Module:</span>
          <p className="mt-0.5">
            Returned items are physically handed back from the sales counter to the main godown or owner. 
            All returned items are subtracted automatically from issued quantities during daily closing reconciliation 
            (<strong>Net Accounted Quantity = Issued Quantity - Returned Quantity</strong>).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form: Record Return */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs h-fit">
          <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-blue-600" />
            Record Item Return
          </h3>

          <form onSubmit={handleProcessReturn} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Item *</label>
              <select
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                required
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
              >
                <option value="">-- Choose Item for Return --</option>
                {items.map(it => (
                  <option key={it.id} value={it.id}>
                    {it.name} [{it.classification === 'important_daily' ? 'Daily Important' : 'Weekly'}]
                  </option>
                ))}
              </select>
            </div>

            {selectedItem && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-slate-600 text-[11px]">
                <div>Current Godown Stock: <strong>{selectedItem.current_stock} {selectedItem.unit}</strong></div>
                <div>Selling Price: <strong>₹{selectedItem.selling_price.toFixed(2)}</strong></div>
                <div className="text-purple-700 font-semibold">Classification: {selectedItem.classification.toUpperCase()}</div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Return Quantity *</label>
              <input
                type="number"
                min="1"
                required
                placeholder="Number of units returned"
                value={returnQty}
                onChange={(e) => setReturnQty(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reason / Remarks</label>
              <input
                type="text"
                placeholder="e.g. Unsold at closing, defective packaging..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold rounded-xl transition-colors cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
            >
              <FileCheck className="w-4 h-4" />
              {submitting ? 'Recording...' : 'SUBMIT RETURN TRANSACTION'}
            </button>
          </form>
        </div>

        {/* History List */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-sm">Return Transactions History</h3>
            <span className="text-xs text-slate-400">{returnHistory.length} recorded</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Date</th>
                  <th className="py-2.5 px-4 font-semibold">Attendant</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returnHistory.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      No return transactions submitted yet.
                    </td>
                  </tr>
                ) : (
                  returnHistory.map(ret => (
                    <tr key={ret.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4 font-medium text-slate-800">
                        {new Date(ret.created_at).toLocaleDateString()}
                        <div className="text-[10px] text-slate-400">{new Date(ret.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{ret.employee_name}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                          {ret.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{ret.remarks || 'Standard Return'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
