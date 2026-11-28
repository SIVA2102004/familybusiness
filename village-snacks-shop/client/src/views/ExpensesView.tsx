import React, { useState, useEffect } from 'react';
import { 
  Wallet, 
  Plus, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Tag, 
  Calendar, 
  IndianRupee,
  Receipt,
  Upload,
  FileText,
  ExternalLink,
  Eye,
  X
} from 'lucide-react';
import { ExpenseRecord } from '../types';
import { apiRequest } from '../services/api';

interface ExpensesViewProps {
  isOwner: boolean;
  onRefresh: () => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({ isOwner, onRefresh }) => {
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Shop Rent');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [paidBy, setPaidBy] = useState('');
  const [description, setDescription] = useState('');
  const [includeInWeekly, setIncludeInWeekly] = useState(true);
  const [billFileUrl, setBillFileUrl] = useState('');
  const [billFileName, setBillFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [viewingDocUrl, setViewingDocUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchExpenses = async () => {
    try {
      const data = await apiRequest('/expenses');
      setExpenses(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert('File size exceeds 8MB limit');
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64Data = reader.result as string;
        const res = await apiRequest<{ fileUrl: string }>('/upload', {
          method: 'POST',
          body: JSON.stringify({
            fileData: base64Data,
            fileName: file.name,
            fileType: file.type
          })
        });
        setBillFileUrl(res.fileUrl);
        setBillFileName(file.name);
      } catch (err: any) {
        alert(err.message || 'Error uploading file');
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!name || isNaN(amt) || amt <= 0) {
      alert('Please enter a valid expense title and amount');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          name,
          category,
          amount: amt,
          payment_method: paymentMethod,
          expense_date: expenseDate,
          paid_by: paidBy,
          description,
          bill_photo_url: billFileUrl || null,
          include_in_weekly_closing: includeInWeekly
        })
      });

      setShowModal(false);
      setName('');
      setAmount('');
      setDescription('');
      setBillFileUrl('');
      setBillFileName('');
      fetchExpenses();
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error recording expense');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleWeekly = async (id: string, currentVal: number) => {
    try {
      const newVal = currentVal === 1 ? 0 : 1;
      await apiRequest(`/expenses/${id}/toggle-weekly`, {
        method: 'PUT',
        body: JSON.stringify({ include_in_weekly_closing: newVal === 1 })
      });
      fetchExpenses();
      onRefresh();
    } catch (e: any) {
      alert(e.message || 'Error updating expense status');
    }
  };

  const handleApprove = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/expenses/${id}/approve`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      fetchExpenses();
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error updating expense status');
    }
  };

  const categories = [
    'Shop Rent',
    'Electricity',
    'Transport',
    'Stock Purchase',
    'Employee Salary',
    'Repairs',
    'Packaging',
    'Miscellaneous'
  ];

  const totalExpenseSum = expenses
    .filter(e => e.approval_status === 'approved')
    .reduce((acc, e) => acc + e.amount, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <Wallet className="w-4 h-4 text-rose-500" />
            Shop Expense & Bill Tracker
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Approved Expenses Total: <strong>₹{totalExpenseSum.toFixed(2)}</strong></p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Record Expense Bill
        </button>
      </div>

      {/* Expenses Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Expense Title</th>
                <th className="py-2.5 px-3 font-semibold">Category</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Method</th>
                <th className="py-2.5 px-3 font-semibold">Recorded By</th>
                <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                <th className="py-2.5 px-3 font-semibold text-center">Reference Doc</th>
                <th className="py-2.5 px-3 font-semibold text-center">Weekly Closing</th>
                <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                {isOwner && <th className="py-2.5 px-4 font-semibold text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={isOwner ? 10 : 9} className="py-8 text-center text-slate-400">
                    No expense bills recorded yet.
                  </td>
                </tr>
              ) : (
                expenses.map(e => (
                  <tr key={e.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800">{e.name}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-semibold">
                        {e.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{e.expense_date}</td>
                    <td className="py-3 px-3 text-slate-600 uppercase font-medium">{e.payment_method}</td>
                    <td className="py-3 px-3 text-slate-600">{e.recorded_by_name}</td>
                    <td className="py-3 px-3 text-right font-bold text-rose-600">₹{e.amount.toFixed(2)}</td>
                    <td className="py-3 px-3 text-center">
                      {e.bill_photo_url ? (
                        <button
                          type="button"
                          onClick={() => setViewingDocUrl(e.bill_photo_url!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                        >
                          <Eye className="w-3 h-3 text-amber-600" />
                          View {e.bill_photo_url.endsWith('.pdf') ? 'PDF' : 'Bill'}
                        </button>
                      ) : (
                        <span className="text-slate-300 text-[11px]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {isOwner ? (
                        <button
                          type="button"
                          onClick={() => handleToggleWeekly(e.id, e.include_in_weekly_closing ?? 1)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-all border ${
                            (e.include_in_weekly_closing ?? 1) === 1
                              ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                              : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200'
                          }`}
                          title="Click to toggle between Weekly Calculation or Keep Separately"
                        >
                          <span className={`w-2 h-2 rounded-full ${
                            (e.include_in_weekly_closing ?? 1) === 1 ? 'bg-indigo-600' : 'bg-slate-400'
                          }`} />
                          {(e.include_in_weekly_closing ?? 1) === 1 ? 'In Weekly Closing' : 'Kept Separate'}
                        </button>
                      ) : (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          (e.include_in_weekly_closing ?? 1) === 1
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {(e.include_in_weekly_closing ?? 1) === 1 ? 'In Weekly' : 'Separate'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        e.approval_status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : e.approval_status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {e.approval_status}
                      </span>
                    </td>
                    {isOwner && (
                      <td className="py-3 px-4 text-right space-x-1">
                        {e.approval_status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(e.id, 'approved')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleApprove(e.id, 'rejected')}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Expense Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-800 text-base mb-3">Record Shop Expense</h3>

            <form onSubmit={handleCreateExpense} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Expense Title / Item *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Daily packaging polybags, electricity bill"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    {categories.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (INR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="₹ 500"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    <option value="cash">Cash from Register</option>
                    <option value="upi">UPI / Online</option>
                    <option value="bank">Partner Bank Account</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description / Bill Memo</label>
                <input
                  type="text"
                  placeholder="Vendor name or purpose"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              {/* Upload JPG / PNG / PDF File */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Upload Reference Bill (JPG, PNG, PDF)</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 border border-dashed border-slate-300 hover:border-amber-500 rounded-xl p-2.5 bg-slate-50 hover:bg-amber-50/30 flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <Upload className="w-4 h-4 text-amber-600" />
                    <span className="text-slate-600 font-medium">
                      {uploading ? 'Uploading Document...' : billFileName ? billFileName : 'Select JPG, PNG or PDF file'}
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf,application/pdf,image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  {billFileUrl && (
                    <button
                      type="button"
                      onClick={() => { setBillFileUrl(''); setBillFileName(''); }}
                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-xl border border-rose-200 cursor-pointer"
                      title="Remove file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {billFileUrl && (
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-emerald-600 font-semibold">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Uploaded online & accessible across all devices!
                  </div>
                )}
              </div>

              {/* Weekly Calculation Sliding Button */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-800 text-xs">Include in Weekly Calculation</div>
                  <div className="text-[11px] text-slate-500">
                    {includeInWeekly 
                      ? 'Deducted automatically during Weekly Closing' 
                      : 'Kept separately (Not deducted from weekly sales)'}
                  </div>
                </div>

                {/* Sliding Toggle Switch */}
                <button
                  type="button"
                  onClick={() => setIncludeInWeekly(!includeInWeekly)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                    includeInWeekly ? 'bg-indigo-600' : 'bg-slate-300'
                  }`}
                  role="switch"
                  aria-checked={includeInWeekly}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      includeInWeekly ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl"
                >
                  Save Expense Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Viewer Modal for JPG, PNG, PDF */}
      {viewingDocUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-600" />
                Attached Expense Document / Receipt
              </h3>
              <div className="flex items-center gap-2">
                <a
                  href={viewingDocUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Full
                </a>
                <button
                  type="button"
                  onClick={() => setViewingDocUrl(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-2 my-2 bg-slate-50 rounded-xl flex items-center justify-center min-h-[300px]">
              {viewingDocUrl.toLowerCase().endsWith('.pdf') ? (
                <iframe
                  src={viewingDocUrl}
                  title="PDF Document"
                  className="w-full h-[65vh] rounded-lg border border-slate-200"
                />
              ) : (
                <img
                  src={viewingDocUrl}
                  alt="Expense Attachment"
                  className="max-h-[65vh] w-auto object-contain rounded-lg shadow-xs"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
