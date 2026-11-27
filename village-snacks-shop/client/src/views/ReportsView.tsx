import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Filter, 
  Table, 
  Calendar, 
  IndianRupee,
  Layers
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { exportToCSV, exportToExcel, generateClosingPDF } from '../utils/exportUtils';

export const ReportsView: React.FC = () => {
  const [reportType, setReportType] = useState('daily_sales');
  const [sales, setSales] = useState<any[]>([]);
  const [dailyClosings, setDailyClosings] = useState<any[]>([]);
  const [weeklyClosings, setWeeklyClosings] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const s = await apiRequest('/sales');
      const dc = await apiRequest('/closings/daily');
      const wc = await apiRequest('/closings/weekly');
      const ex = await apiRequest('/expenses');
      setSales(s);
      setDailyClosings(dc);
      setWeeklyClosings(wc);
      setExpenses(ex);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, []);

  const handleExportCSV = () => {
    if (reportType === 'daily_sales') {
      const rows = sales.map(s => ({
        Receipt_No: s.receipt_no,
        Date_Time: s.sale_date,
        Employee: s.employee_name,
        Customer: s.customer_name || 'Counter Customer',
        Subtotal: s.subtotal,
        Discount: s.discount,
        Total_Amount: s.total_amount,
        Payment_Method: s.payment_method
      }));
      exportToCSV('Daily_Sales_Report', rows);
    } else if (reportType === 'daily_closings') {
      const rows = dailyClosings.map(dc => ({
        Closing_Date: dc.closing_date,
        Employee: dc.employee_name,
        Total_Issued: dc.total_items_issued,
        Total_Returned: dc.total_items_returned,
        Total_Sold: dc.total_items_sold,
        Expected_Amount: dc.expected_sales_amount,
        Actual_Collected: dc.total_collected,
        Difference: dc.difference,
        Status: dc.status
      }));
      exportToCSV('Important_Items_Daily_Closing_Report', rows);
    } else if (reportType === 'weekly_closings') {
      const rows = weeklyClosings.map(wc => ({
        Week_Start: wc.week_start_date,
        Week_End: wc.week_end_date,
        Employee: wc.employee_name,
        Sold_Quantity: wc.total_items_sold,
        Expected_Amount: wc.expected_sales_amount,
        Actual_Collected: wc.total_collected,
        Difference: wc.difference,
        Status: wc.status
      }));
      exportToCSV('Weekly_Account_Items_Closing_Report', rows);
    } else if (reportType === 'expenses') {
      const rows = expenses.map(e => ({
        Title: e.name,
        Category: e.category,
        Date: e.expense_date,
        Amount: e.amount,
        Payment_Method: e.payment_method,
        Recorded_By: e.recorded_by_name,
        Status: e.approval_status
      }));
      exportToCSV('Shop_Expenses_Report', rows);
    }
  };

  const handleExportExcel = () => {
    const sheets = [
      {
        name: 'Sales',
        data: sales.map(s => ({ Receipt: s.receipt_no, Date: s.sale_date, Total: s.total_amount, Method: s.payment_method }))
      },
      {
        name: 'Daily Important Closings',
        data: dailyClosings.map(dc => ({ Date: dc.closing_date, Expected: dc.expected_sales_amount, Collected: dc.total_collected, Diff: dc.difference }))
      },
      {
        name: 'Expenses',
        data: expenses.map(e => ({ Title: e.name, Amount: e.amount, Category: e.category, Date: e.expense_date }))
      }
    ];
    exportToExcel('Village_Snacks_Complete_Financial_Audit', sheets);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-700">Select Report Type:</label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
          >
            <option value="daily_sales">Daily Customer Sales History</option>
            <option value="daily_closings">Daily Important Items Closings</option>
            <option value="weekly_closings">Weekly Account Items Closings</option>
            <option value="expenses">Shop Expenses & Bills</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Report Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm capitalize">
            {reportType.replace('_', ' ')} Records
          </h3>
          <span className="text-xs text-slate-400">Audited Financial Table</span>
        </div>

        <div className="overflow-x-auto max-h-[500px]">
          {reportType === 'daily_sales' && (
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Receipt</th>
                  <th className="py-2.5 px-3 font-semibold">Date & Time</th>
                  <th className="py-2.5 px-3 font-semibold">Employee</th>
                  <th className="py-2.5 px-3 font-semibold">Customer</th>
                  <th className="py-2.5 px-3 font-semibold">Method</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Net Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-bold text-slate-800">{s.receipt_no}</td>
                    <td className="py-2.5 px-3 text-slate-600">{new Date(s.sale_date).toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-slate-700">{s.employee_name}</td>
                    <td className="py-2.5 px-3 text-slate-500">{s.customer_name || 'Walk-in'}</td>
                    <td className="py-2.5 px-3 uppercase font-semibold">{s.payment_method}</td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900">₹{s.total_amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'daily_closings' && (
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 sticky top-0 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Closing Date</th>
                  <th className="py-2.5 px-3 font-semibold">Attendant</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Issued</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Returned</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Sold Units</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Expected</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Collected</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Difference</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dailyClosings.map(dc => (
                  <tr key={dc.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-4 font-bold text-slate-800">{dc.closing_date}</td>
                    <td className="py-2.5 px-3 text-slate-700">{dc.employee_name}</td>
                    <td className="py-2.5 px-3 text-center">{dc.total_items_issued}</td>
                    <td className="py-2.5 px-3 text-center text-blue-600 font-bold">{dc.total_items_returned}</td>
                    <td className="py-2.5 px-3 text-center text-purple-700 font-bold">{dc.total_items_sold}</td>
                    <td className="py-2.5 px-3 text-right">₹{dc.expected_sales_amount.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">₹{dc.total_collected.toFixed(2)}</td>
                    <td className={`py-2.5 px-3 text-right font-bold ${dc.difference < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      ₹{dc.difference.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100">
                        {dc.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
