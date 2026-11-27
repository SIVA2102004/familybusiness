import React from 'react';
import { 
  TrendingUp, 
  IndianRupee, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  ArrowUpRight, 
  Package, 
  ShoppingCart, 
  FileText,
  CalendarCheck,
  CalendarRange,
  ShieldCheck,
  RotateCcw,
  Wallet
} from 'lucide-react';

interface DashboardViewProps {
  metrics: any;
  user: any;
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ metrics, user, onNavigate }) => {
  if (!metrics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  const { salesSummary, expenseSummary, netCash, stockSummary, pendingClosings, todayClosing, recentSales } = metrics;

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 rounded-2xl p-6 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 bg-white/20 backdrop-blur-xs rounded-full text-xs font-semibold uppercase tracking-wider">
            {user.role === 'owner' ? 'Partner Remote Oversight' : 'Employee On-Duty Terminal'}
          </span>
          <h2 className="text-2xl font-bold mt-2">Namaste, {user.name}!</h2>
          <p className="text-amber-100 text-xs sm:text-sm mt-1">
            {user.role === 'owner'
              ? 'Real-time overview of village snacks shop performance, stock inventory, and employee submissions.'
              : 'Record customer sales, issue stock, process returns, and submit daily closing for partner verification.'}
          </p>
        </div>
        {user.role === 'employee' ? (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('sales')}
              className="px-4 py-2.5 bg-white text-amber-700 font-bold text-xs rounded-xl shadow-md hover:bg-amber-50 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <ShoppingCart className="w-4 h-4" />
              RECORD SALE
            </button>
            <button
              onClick={() => onNavigate('daily_closing')}
              className="px-4 py-2.5 bg-amber-900/60 text-white font-bold text-xs rounded-xl hover:bg-amber-900/80 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <CalendarCheck className="w-4 h-4" />
              DAILY CLOSING
            </button>
          </div>
        ) : (
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/20 text-xs">
            <div className="text-amber-200">Profit Share Entitlement:</div>
            <div className="text-xl font-bold">{user.profitShare || 0}%</div>
          </div>
        )}
      </div>

      {/* 10 Dashboard Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* Card 1: Today's Sales */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Today's Sales</span>
            <IndianRupee className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            ₹{Number(salesSummary?.today_sales || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span className="font-semibold text-emerald-600">{salesSummary?.today_sales_count || 0}</span> orders completed
          </div>
        </div>

        {/* Card 2: Today's Cash */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Cash in Hand</span>
            <Wallet className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            ₹{Number(salesSummary?.today_cash || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Physical cash sales</div>
        </div>

        {/* Card 3: Today's UPI */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Today's UPI</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            ₹{Number(salesSummary?.today_upi || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Direct bank transfers</div>
        </div>

        {/* Card 4: Today's Expenses */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Today's Expenses</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            ₹{Number(expenseSummary?.today_expenses || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {expenseSummary?.today_expense_count || 0} bills recorded
          </div>
        </div>

        {/* Card 5: Net Expected Cash */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Net Day Cash</span>
            <CheckCircle className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            ₹{Number(netCash || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Cash minus expenses</div>
        </div>

        {/* Card 6: Daily Important Status */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Daily Closing</span>
            <CalendarCheck className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-base font-bold capitalize">
            {todayClosing ? (
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                todayClosing.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {todayClosing.status}
              </span>
            ) : (
              <span className="text-rose-600 text-xs">Pending Submission</span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Important daily items</div>
        </div>

        {/* Card 7: Weekly Closing Status */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Weekly Closing</span>
            <CalendarRange className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-sm font-bold text-slate-800">
            {pendingClosings?.pending_weekly_closings > 0 ? (
              <span className="text-amber-600 font-bold">{pendingClosings.pending_weekly_closings} Awaiting Review</span>
            ) : (
              <span className="text-slate-600 font-medium">Cycle Regular</span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Weekly account items</div>
        </div>

        {/* Card 8: Total Inventory */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Total Stock</span>
            <Package className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {stockSummary?.total_stock_quantity || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">{stockSummary?.total_items || 0} active products</div>
        </div>

        {/* Card 9: Stock Alerts */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-xl font-bold text-rose-600">
            {(stockSummary?.low_stock_count || 0) + (stockSummary?.out_of_stock_count || 0)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {stockSummary?.low_stock_count || 0} low, {stockSummary?.out_of_stock_count || 0} out
          </div>
        </div>

        {/* Card 10: Pending Approvals */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>Pending Approvals</span>
            <ShieldCheck className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-slate-900">
            {(pendingClosings?.pending_daily_closings || 0) + (pendingClosings?.pending_weekly_closings || 0) + (pendingClosings?.pending_expenses || 0)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Tasks requiring owner review</div>
        </div>
      </div>

      {/* Quick Launchpad for Shop Operations */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs">
        <h3 className="font-bold text-slate-800 text-sm mb-3">Quick Operational Launchpad</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            onClick={() => onNavigate(user.role === 'owner' ? 'issues' : 'issue_cart')}
            className="p-3 bg-amber-50 hover:bg-amber-100 rounded-xl text-left border border-amber-200 transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold mb-2 group-hover:scale-105 transition-transform">
              <Package className="w-4 h-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Issue Items</div>
            <div className="text-[10px] text-slate-500">Distribute for selling</div>
          </button>

          <button
            onClick={() => onNavigate('sales')}
            className="p-3 bg-emerald-50 hover:bg-emerald-100 rounded-xl text-left border border-emerald-200 transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold mb-2 group-hover:scale-105 transition-transform">
              <ShoppingCart className="w-4 h-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Record Sale</div>
            <div className="text-[10px] text-slate-500">Cash, UPI & discounts</div>
          </button>

          <button
            onClick={() => onNavigate('returns')}
            className="p-3 bg-blue-50 hover:bg-blue-100 rounded-xl text-left border border-blue-200 transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-500 text-white flex items-center justify-center font-bold mb-2 group-hover:scale-105 transition-transform">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Return Items</div>
            <div className="text-[10px] text-slate-500">Deduct & log returns</div>
          </button>

          <button
            onClick={() => onNavigate('daily_closing')}
            className="p-3 bg-purple-50 hover:bg-purple-100 rounded-xl text-left border border-purple-200 transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-500 text-white flex items-center justify-center font-bold mb-2 group-hover:scale-105 transition-transform">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Daily Closing</div>
            <div className="text-[10px] text-slate-500">Important daily items</div>
          </button>

          <button
            onClick={() => onNavigate('weekly_closing')}
            className="p-3 bg-rose-50 hover:bg-rose-100 rounded-xl text-left border border-rose-200 transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-500 text-white flex items-center justify-center font-bold mb-2 group-hover:scale-105 transition-transform">
              <CalendarRange className="w-4 h-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Weekly Closing</div>
            <div className="text-[10px] text-slate-500">Weekly account items</div>
          </button>

          <button
            onClick={() => onNavigate('reports')}
            className="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl text-left border border-slate-200 transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-700 text-white flex items-center justify-center font-bold mb-2 group-hover:scale-105 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
            <div className="text-xs font-bold text-slate-800">Reports & Export</div>
            <div className="text-[10px] text-slate-500">PDF, Excel & CSV</div>
          </button>
        </div>
      </div>

      {/* Recent Sales History */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-slate-800 text-sm">Recent Counter Sales</h3>
          </div>
          <button
            onClick={() => onNavigate('sales')}
            className="text-xs text-amber-600 hover:text-amber-700 font-semibold cursor-pointer"
          >
            View all sales →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Receipt No</th>
                <th className="py-2.5 px-4 font-semibold">Time</th>
                <th className="py-2.5 px-4 font-semibold">Attendant</th>
                <th className="py-2.5 px-4 font-semibold">Method</th>
                <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentSales?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    No sales recorded today yet.
                  </td>
                </tr>
              ) : (
                recentSales?.map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-slate-800">{s.receipt_no}</td>
                    <td className="py-2.5 px-4 text-slate-500">{new Date(s.sale_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="py-2.5 px-4 text-slate-700">{s.employee_name}</td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full text-[10px] font-semibold uppercase">
                        {s.payment_method}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-slate-900">₹{Number(s.total_amount).toFixed(2)}</td>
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
