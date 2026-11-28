import React, { useState, useEffect } from 'react';
import { User, Item, Category, IssueCartItem } from './types';
import { getAuthToken, clearAuth, apiRequest } from './services/api';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ReceiptModal } from './components/ReceiptModal';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { InventoryView } from './views/InventoryView';
import { IssueCartView } from './views/IssueCartView';
import { ReturnsView } from './views/ReturnsView';
import { SalesView } from './views/SalesView';
import { DailyClosingView } from './views/DailyClosingView';
import { WeeklyClosingView } from './views/WeeklyClosingView';
import { ExpensesView } from './views/ExpensesView';
import { PartnersView } from './views/PartnersView';
import { ReportsView } from './views/ReportsView';
import { AuditLogView } from './views/AuditLogView';
import { SettingsView } from './views/SettingsView';
import { StockMovementView } from './views/StockMovementView';
import { IssueHistoryView } from './views/IssueHistoryView';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isWsConnected, setIsWsConnected] = useState<boolean>(false);
  const [receiptModalData, setReceiptModalData] = useState<any>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Global Shop Data
  const [metrics, setMetrics] = useState<any>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [issueCart, setIssueCart] = useState<IssueCartItem[]>([]);

  // Check existing session
  useEffect(() => {
    const token = getAuthToken();
    const storedUser = localStorage.getItem('vss_user');
    if (token && storedUser) {
      try {
        const u = JSON.parse(storedUser);
        setUser(u);
      } catch (e) {
        clearAuth();
      }
    }
  }, []);

  // Fetch Core Data
  const loadCoreData = async () => {
    if (!user) return;
    try {
      const [m, it, cat] = await Promise.all([
        apiRequest('/dashboard/metrics'),
        apiRequest('/items'),
        apiRequest('/categories')
      ]);
      setMetrics(m);
      setItems(it);
      setCategories(cat);
    } catch (e) {
      console.error('Error fetching core shop data:', e);
    }
  };

  useEffect(() => {
    if (user) {
      loadCoreData();
    }
  }, [user]);

  // Real-Time WebSocket Live Sync + Mobile Background Wakeup & Polling
  useEffect(() => {
    if (!user) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? `${protocol}//${window.location.hostname}:5000`
      : `${protocol}//${host}`;
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;
    let pingInterval: any = null;

    const connectWs = () => {
      try {
        if (ws) {
          ws.close();
        }
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          setIsWsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            // Whenever ANY mutation occurs on any device, automatically refresh data
            if ([
              'INVENTORY_CHANGED', 'ISSUE_CREATED', 'SALE_RECORDED',
              'RETURN_SUBMITTED', 'DAILY_CLOSING_SUBMITTED', 'WEEKLY_CLOSING_SUBMITTED',
              'DAILY_CLOSING_VERIFIED', 'WEEKLY_CLOSING_VERIFIED',
              'EXPENSE_RECORDED', 'EXPENSE_STATUS_CHANGED', 'SETTINGS_UPDATED',
              'CATEGORY_UPDATED'
            ].includes(parsed.type)) {
              loadCoreData();
            }
          } catch (err) {
            console.error('WS parse error:', err);
          }
        };

        ws.onclose = () => {
          setIsWsConnected(false);
          clearTimeout(reconnectTimeout);
          reconnectTimeout = setTimeout(connectWs, 2000);
        };

        ws.onerror = () => {
          ws?.close();
        };
      } catch (e) {
        clearTimeout(reconnectTimeout);
        reconnectTimeout = setTimeout(connectWs, 2000);
      }
    };

    connectWs();

    // 1. Mobile Wakeup: When phone screen unlocks or user switches back to browser tab, immediately refresh
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadCoreData();
        if (!ws || ws.readyState !== WebSocket.OPEN) {
          connectWs();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    // 2. Continuous 4-Second Auto-Sync Polling
    // Guarantees mobile and laptop sync with 0 delay even if mobile network throttles WebSockets
    const syncInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadCoreData();
      }
    }, 4000);

    return () => {
      clearTimeout(reconnectTimeout);
      clearInterval(syncInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      ws?.close();
    };
  }, [user]);

  // Cart Management
  const handleAddToCart = (item: Item, qty = 1) => {
    setIssueCart(prev => {
      const existing = prev.find(ci => ci.item.id === item.id);
      if (existing) {
        return prev.map(ci => ci.item.id === item.id ? { ...ci, quantity: ci.quantity + qty } : ci);
      }
      return [...prev, { item, quantity: qty }];
    });
    setCurrentTab(user?.role === 'owner' ? 'issues' : 'issue_cart');
  };

  const handleUpdateCartQty = (itemOrId: string | Item, qty: number) => {
    const id = typeof itemOrId === 'string' ? itemOrId : itemOrId.id;
    setIssueCart(prev => {
      const existing = prev.find(ci => ci.item.id === id);
      if (existing) {
        if (qty <= 0) {
          return prev.filter(ci => ci.item.id !== id);
        }
        return prev.map(ci => ci.item.id === id ? { ...ci, quantity: qty } : ci);
      }
      if (typeof itemOrId !== 'string' && qty > 0) {
        return [...prev, { item: itemOrId, quantity: qty }];
      }
      // If only id was passed and item is not in cart yet, look it up in items
      const foundItem = items.find(it => it.id === id);
      if (foundItem && qty > 0) {
        return [...prev, { item: foundItem, quantity: qty }];
      }
      return prev;
    });
  };

  const handleRemoveCartItem = (itemId: string) => {
    setIssueCart(prev => prev.filter(ci => ci.item.id !== itemId));
  };

  const handleClearCart = () => {
    setIssueCart([]);
  };

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setCurrentTab('dashboard');
  };

  if (!user) {
    return <LoginView onLoginSuccess={(u) => setUser(u)} />;
  }

  const isOwner = user.role === 'owner';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Navigation Bar */}
      <Navbar
        user={user}
        onLogout={handleLogout}
        onRefresh={loadCoreData}
        isWsConnected={isWsConnected}
        onToggleMobileMenu={() => setIsMobileMenuOpen(prev => !prev)}
        isMobileMenuOpen={isMobileMenuOpen}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Sidebar */}
        <Sidebar
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          role={user.role}
          reconciliationMode={user.reconciliationMode}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        {/* Main Content Workspace */}
        <main className="flex-1 p-3 sm:p-5 lg:p-8 overflow-y-auto pb-20 md:pb-8 w-full max-w-full">
          {currentTab === 'dashboard' && (
            <DashboardView
              metrics={metrics}
              user={user}
              onNavigate={(tab) => setCurrentTab(tab)}
            />
          )}

          {currentTab === 'inventory' && (
            <InventoryView
              items={items}
              categories={categories}
              isOwner={isOwner}
              onRefresh={loadCoreData}
              onAddToCart={handleAddToCart}
            />
          )}

          {(currentTab === 'issues' || currentTab === 'issue_cart') && (
            <div className="space-y-8">
              <IssueCartView
                cart={issueCart}
                availableItems={items}
                onUpdateQuantity={handleUpdateCartQty}
                onRemoveItem={handleRemoveCartItem}
                onClearCart={handleClearCart}
                onIssueSuccess={(receipt) => setReceiptModalData(receipt)}
              />
              <IssueHistoryView
                onViewReceipt={(receipt) => setReceiptModalData(receipt)}
              />
            </div>
          )}

          {currentTab === 'returns' && (
            <ReturnsView
              items={items}
              isOwner={isOwner}
              onRefresh={loadCoreData}
            />
          )}

          {currentTab === 'sales' && (
            <SalesView
              items={items}
              isOwner={isOwner}
              onRefresh={loadCoreData}
              onSaleCompleted={(receipt) => setReceiptModalData(receipt)}
            />
          )}

          {currentTab === 'daily_closing' && (
            <DailyClosingView
              isOwner={isOwner}
              reconciliationMode={user.reconciliationMode}
              onRefresh={loadCoreData}
            />
          )}

          {currentTab === 'weekly_closing' && (
            <WeeklyClosingView
              isOwner={isOwner}
              onRefresh={loadCoreData}
            />
          )}

          {currentTab === 'expenses' && (
            <ExpensesView
              isOwner={isOwner}
              onRefresh={loadCoreData}
            />
          )}

          {currentTab === 'stock_movement' && (
            <StockMovementView />
          )}

          {currentTab === 'partners' && (
            <PartnersView />
          )}

          {currentTab === 'reports' && (
            <ReportsView />
          )}

          {currentTab === 'audit_log' && (
            <AuditLogView />
          )}

          {currentTab === 'settings' && (
            <SettingsView />
          )}

          {currentTab === 'history' && (
            <IssueHistoryView
              onViewReceipt={(receipt) => setReceiptModalData(receipt)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Quick-Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-slate-200 z-30 px-2 py-1.5 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setCurrentTab('dashboard')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
            currentTab === 'dashboard' ? 'text-amber-600 bg-amber-50' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <span className="text-base leading-none">📊</span>
          <span>Dashboard</span>
        </button>

        <button
          onClick={() => setCurrentTab('inventory')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
            currentTab === 'inventory' ? 'text-amber-600 bg-amber-50' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <span className="text-base leading-none">📦</span>
          <span>Inventory</span>
        </button>

        <button
          onClick={() => setCurrentTab(isOwner ? 'issues' : 'issue_cart')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
            (currentTab === 'issues' || currentTab === 'issue_cart') ? 'text-amber-600 bg-amber-50' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <span className="text-base leading-none">🚚</span>
          <span>Issue</span>
        </button>

        <button
          onClick={() => setCurrentTab('daily_closing')}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
            currentTab === 'daily_closing' ? 'text-amber-600 bg-amber-50' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <span className="text-base leading-none">📅</span>
          <span>Closing</span>
        </button>

        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
        >
          <span className="text-base leading-none">☰</span>
          <span>More</span>
        </button>
      </nav>

      {/* Printable Receipt Modal */}
      {receiptModalData && (
        <ReceiptModal
          isOpen={!!receiptModalData}
          onClose={() => setReceiptModalData(null)}
          title={receiptModalData.title}
          receiptNumber={receiptModalData.receiptNumber}
          date={receiptModalData.date}
          employeeName={receiptModalData.employeeName}
          items={receiptModalData.items}
          subtotal={receiptModalData.subtotal}
          discount={receiptModalData.discount}
          totalAmount={receiptModalData.totalAmount}
          paymentMethod={receiptModalData.paymentMethod}
          remarks={receiptModalData.remarks}
          shopName={user.businessName}
        />
      )}
    </div>
  );
}

export default App;
