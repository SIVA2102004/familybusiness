import React, { useState, useEffect } from 'react';
import { 
  CalendarRange, 
  IndianRupee, 
  CheckCircle2, 
  XCircle, 
  Download, 
  AlertCircle,
  FileCheck
} from 'lucide-react';
import { WeeklyClosing, WeeklyClosingItem } from '../types';
import { apiRequest } from '../services/api';
import { generateClosingPDF } from '../utils/exportUtils';

interface WeeklyClosingViewProps {
  isOwner: boolean;
  onRefresh: () => void;
}

export const WeeklyClosingView: React.FC<WeeklyClosingViewProps> = ({ isOwner, onRefresh }) => {
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));

  const [previewData, setPreviewData] = useState<any>(null);
  const [weeklyClosings, setWeeklyClosings] = useState<WeeklyClosing[]>([]);
  const [actualCash, setActualCash] = useState('');
  const [actualUpi, setActualUpi] = useState('');
  const [actualOther, setActualOther] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchPreview = async () => {
    try {
      const data = await apiRequest(`/closings/weekly/calculate-preview?start_date=${startDate}&end_date=${endDate}`);
      setPreviewData(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchClosings = async () => {
    try {
      const list = await apiRequest('/closings/weekly');
      setWeeklyClosings(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchPreview();
    fetchClosings();
  }, [startDate, endDate]);

  const handleItemFieldChange = (index: number, field: string, val: number) => {
    if (!previewData?.items) return;
    const newItems = [...previewData.items];
    const item = { ...newItems[index], [field]: val };

    // Weekly Sold = (Issued + PrevStock) - Returned - Remaining - Damaged
    const sold = Math.max(0, (item.issuedQuantity + (item.previousWeekStock || 0)) - item.returnedQuantity - (item.remainingStock || 0) - (item.damagedQuantity || 0));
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

  const handleSubmitWeekly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewData?.items) return;

    setSubmitting(true);
    try {
      const payload = {
        week_start_date: startDate,
        week_end_date: endDate,
        items: previewData.items,
        actual_cash: parseFloat(actualCash) || 0,
        actual_upi: parseFloat(actualUpi) || 0,
        actual_other: parseFloat(actualOther) || 0,
        employee_remarks: remarks
      };

      await apiRequest('/closings/weekly', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      alert('Weekly closing report submitted successfully for Partner review.');
      fetchClosings();
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error submitting weekly closing');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await apiRequest(`/closings/weekly/${id}/verify`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      alert(`Weekly closing marked as ${status}.`);
      fetchClosings();
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error updating status');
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
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 text-xs text-sky-900 flex items-start gap-3">
        <CalendarRange className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Weekly Account Items Module:</span>
          <p className="mt-0.5">
            This module reconciles all items classified as <strong>Weekly Account Items</strong> (Item B, C, E, F, G, etc.). 
            These are completely excluded from the Daily Important Closing to avoid double accounting.
            Formula: <strong>Sold Quantity = (Issued + PrevStock) - Returned - Remaining Unsold - Damaged</strong>.
          </p>
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-700">Week Start:</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-700">Week End:</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            />
          </div>
        </div>

        <button
          onClick={fetchPreview}
          className="px-4 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
        >
          Recalculate Week
        </button>
      </div>

      {/* Weekly Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">Weekly Account Items Table</h3>
          <span className="text-xs text-sky-700 font-semibold">{previewData?.items?.length || 0} weekly snacks</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Weekly Snack Item</th>
                <th className="py-2.5 px-3 font-semibold text-center">Prev Stock</th>
                <th className="py-2.5 px-3 font-semibold text-center">Issued in Week</th>
                <th className="py-2.5 px-3 font-semibold text-center">Returned</th>
                <th className="py-2.5 px-3 font-semibold text-center">Remaining Unsold</th>
                <th className="py-2.5 px-3 font-semibold text-center">Damaged</th>
                <th className="py-2.5 px-3 font-semibold text-center">Sold Units</th>
                <th className="py-2.5 px-3 font-semibold text-right">Selling Price</th>
                <th className="py-2.5 px-4 font-semibold text-right">Expected Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {previewData?.items?.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400">
                    No Weekly Account Items configured.
                  </td>
                </tr>
              ) : (
                previewData?.items?.map((item: WeeklyClosingItem, idx: number) => (
                  <tr key={item.itemId} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800 flex items-center gap-2.5">
                      <img
                        src={item.photoUrl || 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=500&auto=format&fit=crop&q=60'}
                        alt={item.itemName}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <span>{item.itemName}</span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <input
                        type="number"
                        min="0"
                        value={item.previousWeekStock || 0}
                        onChange={(e) => handleItemFieldChange(idx, 'previousWeekStock', parseInt(e.target.value) || 0)}
                        className="w-14 text-center py-1 border border-slate-200 rounded-lg text-xs"
                      />
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-slate-700">{item.issuedQuantity}</td>
                    <td className="py-3 px-3 text-center font-semibold text-blue-600 bg-blue-50/50">
                      {item.returnedQuantity}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <input
                        type="number"
                        min="0"
                        value={item.remainingStock || 0}
                        onChange={(e) => handleItemFieldChange(idx, 'remainingStock', parseInt(e.target.value) || 0)}
                        className="w-14 text-center py-1 border border-slate-200 rounded-lg text-xs font-bold"
                      />
                    </td>
                    <td className="py-3 px-3 text-center">
                      <input
                        type="number"
                        min="0"
                        value={item.damagedQuantity || 0}
                        onChange={(e) => handleItemFieldChange(idx, 'damagedQuantity', parseInt(e.target.value) || 0)}
                        className="w-14 text-center py-1 border border-slate-200 rounded-lg text-xs text-rose-600 font-bold"
                      />
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-sky-700 bg-sky-50/30">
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

        {/* Weekly Settlement Submission Form */}
        <div className="p-6 bg-slate-50 border-t border-slate-200">
          <form onSubmit={handleSubmitWeekly} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Weekly Physical Cash Collections (INR) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="₹ Cash in box"
                  value={actualCash}
                  onChange={(e) => setActualCash(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Weekly UPI Payments (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="₹ UPI digital payments"
                  value={actualUpi}
                  onChange={(e) => setActualUpi(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Other / Bank Transfers (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="₹ Bank deposits"
                  value={actualOther}
                  onChange={(e) => setActualOther(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Weekly Closing Notes & Settlement Remarks</label>
              <input
                type="text"
                placeholder="Weekly inventory audit notes, wastage explanations, festival weekend summary..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
              />
            </div>

            {/* Reconciliation Comparison Card */}
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="text-slate-400">Total Weekly Sold:</div>
                <div className="text-base font-bold text-slate-800">{previewData?.summary?.totalItemsSold || 0} units</div>
              </div>
              <div>
                <div className="text-slate-400">Weekly Expected Sales:</div>
                <div className="text-base font-bold text-slate-800">₹{expectedVal.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-slate-400">Actual Total Collected:</div>
                <div className="text-base font-bold text-emerald-600">₹{totalCollected.toFixed(2)}</div>
              </div>
              <div>
                <div className="text-slate-400">Net Weekly Difference:</div>
                <div className={`text-base font-bold ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {diff >= 0 ? `+₹${diff.toFixed(2)} (Excess)` : `-₹${Math.abs(diff).toFixed(2)} (Shortage)`}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                <CalendarRange className="w-4 h-4" />
                {submitting ? 'Submitting Report...' : 'SUBMIT WEEKLY CLOSING FOR PARTNER APPROVAL'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* History of Weekly Submissions */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">Past Weekly Closing Reports</h3>
          <span className="text-xs text-slate-400">{weeklyClosings.length} recorded</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Period</th>
                <th className="py-2.5 px-3 font-semibold">Attendant</th>
                <th className="py-2.5 px-3 font-semibold text-right">Expected</th>
                <th className="py-2.5 px-3 font-semibold text-right">Collected</th>
                <th className="py-2.5 px-3 font-semibold text-right">Difference</th>
                <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {weeklyClosings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No weekly reports submitted yet.
                  </td>
                </tr>
              ) : (
                weeklyClosings.map(wc => {
                  const isShortage = wc.difference < 0;

                  return (
                    <tr key={wc.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {wc.week_start_date} to {wc.week_end_date}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{wc.employee_name}</td>
                      <td className="py-3 px-3 text-right text-slate-700">₹{wc.expected_sales_amount.toFixed(2)}</td>
                      <td className="py-3 px-3 text-right font-semibold text-slate-900">₹{wc.total_collected.toFixed(2)}</td>
                      <td className={`py-3 px-3 text-right font-bold ${isShortage ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {isShortage ? `-₹${Math.abs(wc.difference).toFixed(2)}` : `+₹${wc.difference.toFixed(2)}`}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          wc.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : wc.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {wc.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => generateClosingPDF(`Weekly_Closing_${wc.week_end_date}`, wc, [])}
                          className="p-1.5 text-slate-500 hover:text-sky-600 rounded-lg hover:bg-slate-100 cursor-pointer inline-flex"
                          title="Download PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        {isOwner && wc.status === 'submitted' && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleVerify(wc.id, 'approved')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleVerify(wc.id, 'rejected')}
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
