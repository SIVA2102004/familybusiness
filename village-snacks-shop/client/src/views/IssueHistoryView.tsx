import React, { useState, useEffect } from 'react';
import { 
  Truck, 
  Eye, 
  Calendar, 
  User, 
  Hash, 
  IndianRupee,
  Receipt
} from 'lucide-react';
import { apiRequest } from '../services/api';

interface IssueHistoryViewProps {
  onViewReceipt: (issueData: any) => void;
}

export const IssueHistoryView: React.FC<IssueHistoryViewProps> = ({ onViewReceipt }) => {
  const [issues, setIssues] = useState<any[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<any>(null);

  const fetchIssues = async () => {
    try {
      const data = await apiRequest('/issues');
      setIssues(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  const openDetails = async (id: string) => {
    try {
      const full = await apiRequest(`/issues/${id}`);
      setSelectedIssue(full);
      onViewReceipt({
        title: 'Stock Issue Transaction Voucher',
        receiptNumber: full.transaction_ref,
        date: full.created_at,
        employeeName: full.employee_name,
        items: (full.items || []).map((it: any) => ({
          name: it.item_name,
          quantity: it.quantity,
          price: it.selling_price_at_issue,
          total: it.quantity * it.selling_price_at_issue,
          unit: it.unit
        })),
        subtotal: full.total_estimated_value,
        totalAmount: full.total_estimated_value,
        remarks: full.remarks
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <Truck className="w-4 h-4 text-amber-500" />
            Stock Issue & Handover Transaction History
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Vouchers of stock handed to counter attendant</p>
        </div>
        <span className="text-xs text-slate-400">{issues.length} vouchers</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Reference</th>
                <th className="py-2.5 px-3 font-semibold">Date & Time</th>
                <th className="py-2.5 px-3 font-semibold">Issued To</th>
                <th className="py-2.5 px-3 font-semibold text-center">Items Count</th>
                <th className="py-2.5 px-3 font-semibold text-center">Total Units</th>
                <th className="py-2.5 px-3 font-semibold text-right">Estimated Value</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {issues.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No issue transactions recorded yet.
                  </td>
                </tr>
              ) : (
                issues.map(it => (
                  <tr key={it.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-bold text-slate-800">{it.transaction_ref}</td>
                    <td className="py-3 px-3 text-slate-500">{new Date(it.created_at).toLocaleString()}</td>
                    <td className="py-3 px-3 text-slate-700">{it.employee_name}</td>
                    <td className="py-3 px-3 text-center">{it.total_items}</td>
                    <td className="py-3 px-3 text-center font-bold text-slate-900">{it.total_quantity}</td>
                    <td className="py-3 px-3 text-right font-bold text-amber-600">₹{it.total_estimated_value.toFixed(2)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => openDetails(it.id)}
                        className="px-2.5 py-1 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 font-semibold text-[11px]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Voucher
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
