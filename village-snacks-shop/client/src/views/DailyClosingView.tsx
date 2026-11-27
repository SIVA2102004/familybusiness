import React, { useState, useEffect } from 'react';
import { 
  CalendarCheck, 
  IndianRupee, 
  AlertCircle, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  Download, 
  RefreshCw,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { DailyClosing, DailyClosingItem } from '../types';
import { apiRequest } from '../services/api';
import { generateClosingPDF } from '../utils/exportUtils';

interface DailyClosingViewProps {
  isOwner: boolean;
  reconciliationMode: string;
  onRefresh: () => void;
}

export const DailyClosingView: React.FC<DailyClosingViewProps> = ({ isOwner, reconciliationMode, onRefresh }) => {
  const [activeDate, setActiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [previewData, setPreviewData] = useState<any>(null);
  const [dailyClosings, setDailyClosings] = useState<DailyClosing[]>([]);
  const [actualCash, setActualCash] = useState('');
  const [actualUpi, setActualUpi] = useState('');
  const [actualOther, setActualOther] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewRemarks, setReviewRemarks] = useState('');

  const fetchPreview = async (date: string) => {
    try {
      const data = await apiRequest(`/closings/daily/calculate-preview?date=${date}`);
      setPreviewData(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchClosings = async () => {
    try {
      const list = await apiRequest('/closings/daily');
      setDailyClosings(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchPreview(activeDate);
    fetchClosings();
  }, [activeDate]);

  // Update item field in preview
  const handleItemFieldChange = (index: number, field: string, value: number) => {
    if (!previewData?.items) return;
    const newItems = [...previewData.items];
    const item = { ...newItems[index], [field]: value };

    // Recompute Sold and Expected Value based on mode
    let sold = 0;
    if (previewData.reconciliationMode === 'sold_quantity') {
      sold = Math.max(0, item.issuedQuantity - item.returnedQuantity);
    } else {
      sold = Math.max(0, item.issuedQuantity - item.returnedQuantity - (item.damagedQuantity || 0) - (item.remainingStock || 0));
    }
    item.soldQuantity = sold;
    item.expectedSalesValue = sold * item.sellingPrice;
    newItems[index] = item;

    const totalIssued = newItems.reduce((acc, it) => acc + it.issuedQuantity, 0);
    const totalReturned = newItems.reduce((acc, it) => acc + it.returnedQuantity, 0);
    const totalSold = newItems.reduce((acc, it) => acc + it.soldQuantity, 0);
    const expectedAmount = newItems.reduce((acc, it) => acc + it.expectedSalesValue, 0);

    setPreviewData({
      ...previewData,
      items: newItems,
      summary: {
        totalItemsIssued: totalIssued,
        totalItemsReturned: totalReturned,
        totalItemsSold: totalSold,
        expectedSalesAmount: expectedAmount
      }
    });
  };

  // Submit daily closing
  const handleSubmitDailyClosing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewData?.items) return;

    setSubmitting(true);
    try {
      const payload = {
        closing_date: activeDate,
        items: previewData.items,
        actual_cash: parseFloat(actualCash) || 0,
        actual_upi: parseFloat(actualUpi) || 0,
        actual_other: parseFloat(actualOther) || 0,
        employee_remarks: remarks
      };

      await apiRequest('/closings/daily', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      alert('Daily closing submitted successfully for Partner review.');
      fetchClosings();
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error submitting daily closing');
    } finally {
      setSubmitting(false);
    }
  };

  // Owner verification
  const handleVerify = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/closings/daily/${id}/verify`, {
        method: 'PUT',
        body: JSON.stringify({ status, remarks: reviewRemarks })
      });
      alert(`Daily closing marked as ${status}.`);
      setReviewingId(null);
      setReviewRemarks('');
      fetchClosings();
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error updating closing status');
    }
  };

  const cashVal = parseFloat(actualCash) || 0;
  const upiVal = parseFloat(actualUpi) || 0;
  const otherVal = parseFloat(actualOther) || 0;
  const totalCollected = cashVal + upiVal + otherVal;
  const expectedVal = previewData?.summary?.expectedSalesAmount || 0;
  const diff = totalCollected - expectedVal;

  return (
    <div className="space-y-6">
      {/* Top Banner Notice */}
      <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4 text-xs text-purple-900 flex items-start gap-3">
        <CalendarCheck className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Important Daily Items Reconciliation:</span>
          <p className="mt-0.5">
            Only items classified as <strong>Important Daily Items</strong> appear here. 
            All other snacks (Weekly Items) are isolated and accounted for at the weekend.
            Formula: <strong>Net Accounted Quantity = Issued Quantity - Returned Quantity</strong>.
          </p>
        </div>
      </div>

      {/* Date Picker Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Closing Date:</label>
          <input
            type="date"
            value={activeDate}
            onChange={(e) => setActiveDate(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
          />
        </div>

        <div className="text-xs text-slate-500">
          Accounting Policy: <strong className="text-slate-800 uppercase">{previewData?.reconciliationMode?.replace('_', ' ') || 'Sold Quantity'}</strong>
        </div>
      </div>

      {/* Daily Items Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">Important Daily Items Breakdown</h3>
          <span className="text-xs text-purple-700 font-semibold">{previewData?.items?.length || 0} monitored snacks</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Important Snack</th>
                <th className="py-2.5 px-3 font-semibold text-center">Issued Today</th>
                <th className="py-2.5 px-3 font-semibold text-center">Returned</th>
                <th className="py-2.5 px-3 font-semibold text-center">Net Accounted</th>
                {previewData?.reconciliationMode === 'full_stock' && (
                  <>
                    <th className="py-2.5 px-3 font-semibold text-center">Remaining</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Damaged</th>
                  </>
                )}
                <th className="py-2.5 px-3 font-semibold text-center">Sold Qty</th>
                <th className="py-2.5 px-3 font-semibold text-right">Selling Price</th>
                <th className="py-2.5 px-4 font-semibold text-right">Expected Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {previewData?.items?.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No Important Daily Items found. Check Item Master classifications.
                  </td>
                </tr>
              ) : (
                previewData?.items?.map((item: DailyClosingItem, idx: number) => (
                  <tr key={item.itemId} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800 flex items-center gap-2.5">
                      <img
                        src={item.photoUrl || 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=500&auto=format&fit=crop&q=60'}
                        alt={item.itemName}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <span>{item.itemName}</span>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-700">{item.issuedQuantity}</td>
                    <td className="py-3 px-3 text-center">
                      <span className="font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                        {item.returnedQuantity}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-900 bg-slate-50/50">
                      {item.issuedQuantity - item.returnedQuantity}
                    </td>

                    {previewData?.reconciliationMode === 'full_stock' && (
                      <>
                        <td className="py-3 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            value={item.remainingStock || 0}
                            onChange={(e) => handleItemFieldChange(idx, 'remainingStock', parseInt(e.target.value) || 0)}
                            className="w-14 text-center py-1 border border-slate-200 rounded-lg text-xs"
                          />
                        </td>
                        <td className="py-3 px-3 text-center">
                          <input
                            type="number"
                            min="0"
                            value={item.damagedQuantity || 0}
                            onChange={(e) => handleItemFieldChange(idx, 'damagedQuantity', parseInt(e.target.value) || 0)}
                            className="w-14 text-center py-1 border border-slate-200 rounded-lg text-xs"
                          />
                        </td>
                      </>
                    )}

                    <td className="py-3 px-3 text-center font-bold text-purple-700">
                      {item.soldQuantity} {item.unit}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600">₹{item.sellingPrice.toFixed(2)}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">₹{item.expectedSalesValue.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Daily Summary & Submission Section */}
        <div className="p-6 bg-slate-50 border-t border-slate-200">
          <form onSubmit={handleSubmitDailyClosing} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Actual Physical Cash Collected (INR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="₹ Cash count in drawer"
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Actual UPI / QR Collections (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="₹ UPI payment history sum"
                  value={actualUpi}
                  onChange={(e) => setActualUpi(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Other / Card Payments (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="₹ Card/Cheque"
                  value={actualOther}
                  onChange={(e) => setActualOther(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Employee Closing Remarks</label>
              <input
                type="text"
                placeholder="Notes on counter closing, cash difference explanations, village market rush..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
              />
            </div>

            {/* Reconciliation Comparison Card */}
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="text-slate-400">Total Items Accounted:</div>
                <div className="text-base font-bold text-slate-800">{previewData?.summary?.totalItemsSold || 0} units</div>
              </div>
              <div>
                <div className="text-slate-400">Expected Sales Amount:</div>
                <div className="text-base font-bold text-slate-800">₹{expectedVal.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-slate-400">Actual Total Collected:</div>
                <div className="text-base font-bold text-emerald-600">₹{totalCollected.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-slate-400">Cash Difference:</div>
                <div className={`text-base font-bold ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {diff >= 0 ? `+₹${diff.toFixed(2)} (Excess)` : `-₹${Math.abs(diff).toFixed(2)} (Shortage)`}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                <CalendarCheck className="w-4 h-4" />
                {submitting ? 'Submitting Closing...' : 'SUBMIT DAILY CLOSING FOR VERIFICATION'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Submitted Daily Closings List & Partner Verification */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">Past Daily Closing Submissions</h3>
          <span className="text-xs text-slate-400">{dailyClosings.length} recorded</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Closing Date</th>
                <th className="py-2.5 px-3 font-semibold">Employee</th>
                <th className="py-2.5 px-3 font-semibold text-right">Expected</th>
                <th className="py-2.5 px-3 font-semibold text-right">Collected</th>
                <th className="py-2.5 px-3 font-semibold text-right">Difference</th>
                <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dailyClosings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No daily closing reports submitted yet.
                  </td>
                </tr>
              ) : (
                dailyClosings.map(dc => {
                  const isShortage = dc.difference < 0;

                  return (
                    <tr key={dc.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-800">{dc.closing_date}</td>
                      <td className="py-3 px-3 text-slate-600">{dc.employee_name}</td>
                      <td className="py-3 px-3 text-right text-slate-700">₹{dc.expected_sales_amount.toFixed(2)}</td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-900">₹{dc.total_collected.toFixed(2)}</td>
                      <td className={`py-3 px-3 text-right font-bold ${isShortage ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {isShortage ? `-₹${Math.abs(dc.difference).toFixed(2)}` : `+₹${dc.difference.toFixed(2)}`}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          dc.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : dc.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {dc.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => generateClosingPDF(`Daily_Closing_${dc.closing_date}`, dc, [])}
                          className="p-1.5 text-slate-500 hover:text-amber-600 rounded-lg hover:bg-slate-100 cursor-pointer inline-flex"
                          title="Download PDF report"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        {isOwner && dc.status === 'submitted' && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleVerify(dc.id, 'approved')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleVerify(dc.id, 'rejected')}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-[10px] cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
