import React from 'react';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  RotateCcw, 
  Receipt, 
  CalendarCheck, 
  CalendarRange, 
  Wallet, 
  TrendingUp, 
  Users, 
  FileText, 
  ShieldAlert, 
  Settings,
  HelpCircle,
  Truck
} from 'lucide-react';
import { UserRole } from '../types';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  role: UserRole;
  reconciliationMode: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab, role, reconciliationMode }) => {
  // Navigation structure
  const ownerNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventory Master', icon: Package },
    { id: 'issues', label: 'Issue Transactions', icon: Truck },
    { id: 'returns', label: 'Returned Items', icon: RotateCcw },
    { id: 'sales', label: 'Sales Management', icon: ShoppingCart },
    { id: 'daily_closing', label: 'Daily Closing (Important)', icon: CalendarCheck },
    { id: 'weekly_closing', label: 'Weekly Closing', icon: CalendarRange },
    { id: 'expenses', label: 'Expense Tracker', icon: Wallet },
    { id: 'stock_movement', label: 'Stock Audit & Logs', icon: TrendingUp },
    { id: 'partners', label: 'Partners & Brothers', icon: Users },
    { id: 'reports', label: 'Reports & Exports', icon: FileText },
    { id: 'audit_log', label: 'Audit Security Log', icon: ShieldAlert },
    { id: 'settings', label: 'Shop Settings', icon: Settings },
  ];

  const employeeNav = [
    { id: 'dashboard', label: 'Employee Station', icon: LayoutDashboard },
    { id: 'inventory', label: 'Shop Inventory', icon: Package },
    { id: 'issue_cart', label: 'Item Issue Cart', icon: Truck },
    { id: 'returns', label: 'Return Important Items', icon: RotateCcw },
    { id: 'sales', label: 'Record New Sale', icon: ShoppingCart },
    { id: 'daily_closing', label: 'Daily Closing', icon: CalendarCheck },
    { id: 'weekly_closing', label: 'Weekly Closing', icon: CalendarRange },
    { id: 'expenses', label: 'Shop Expenses', icon: Wallet },
    { id: 'history', label: 'My Past Submissions', icon: FileText },
  ];

  const navItems = role === 'owner' ? ownerNav : employeeNav;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 min-h-[calc(100vh-61px)]">
      {/* Navigation List */}
      <div className="p-4 space-y-1 flex-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          {role === 'owner' ? 'Owner Management Hub' : 'Store Attendant Console'}
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Footer Info Box */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/50">
        <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-1.5 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5 font-bold text-slate-800">
            <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
            <span>Active Accounting Rule</span>
          </div>
          <div className="text-[10px] text-slate-500 leading-tight">
            Mode: <strong className="text-slate-700 capitalize">{reconciliationMode?.replace('_', ' ') || 'Sold Quantity'}</strong>
          </div>
          <div className="text-[10px] text-amber-700 font-medium">
            Daily Important items isolated from Weekly items.
          </div>
        </div>
      </div>
    </aside>
  );
};
