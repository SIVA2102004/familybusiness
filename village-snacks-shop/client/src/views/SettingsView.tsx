import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, 
  Save, 
  Store, 
  Sliders, 
  HelpCircle,
  ShieldCheck
} from 'lucide-react';
import { apiRequest } from '../services/api';

export const SettingsView: React.FC = () => {
  const [shopName, setShopName] = useState('');
  const [tagline, setTagline] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [reconciliationMode, setReconciliationMode] = useState('sold_quantity');
  const [weeklyClosingDay, setWeeklyClosingDay] = useState('Sunday');
  const [saving, setSaving] = useState(false);

  const fetchSettings = async () => {
    try {
      const data = await apiRequest('/settings');
      if (data) {
        setShopName(data.name || '');
        setTagline(data.tagline || '');
        setAddress(data.address || '');
        setPhone(data.phone || '');
        setReconciliationMode(data.reconciliation_mode || 'sold_quantity');
        setWeeklyClosingDay(data.weekly_closing_day || 'Sunday');
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/settings', {
        method: 'PUT',
        body: JSON.stringify({
          name: shopName,
          tagline,
          address,
          phone,
          reconciliation_mode: reconciliationMode,
          weekly_closing_day: weeklyClosingDay
        })
      });
      alert('Shop settings and accounting policies saved successfully.');
    } catch (err: any) {
      alert(err.message || 'Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <SettingsIcon className="w-5 h-5 text-amber-500" />
          <div>
            <h3 className="font-bold text-slate-800 text-base">Village Snacks Shop Configuration</h3>
            <p className="text-xs text-slate-400">Manage business details, accounting reconciliation policy, and closing schedules</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5 text-xs">
          <div className="space-y-3">
            <h4 className="font-bold text-slate-700 text-xs uppercase tracking-wider text-amber-700">
              Shop Profile & Receipts
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Shop / Business Name *</label>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contact Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Physical Address / Village Location</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="font-bold text-slate-700 text-xs uppercase tracking-wider text-amber-700">
              Accountability & Closing Modes
            </h4>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Daily Closing Reconciliation Mode *</label>
              <select
                value={reconciliationMode}
                onChange={(e) => setReconciliationMode(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800"
              >
                <option value="sold_quantity">
                  Mode A: Sold Quantity Reconciliation (Sold = Issued Quantity - Returned Quantity)
                </option>
                <option value="full_stock">
                  Mode B: Full Stock Reconciliation (Sold = Issued - Returned - Damaged - Remaining Stock)
                </option>
              </select>
              <p className="text-[11px] text-slate-400 mt-1">
                Mode A is ideal for daily perishable sweets and fast village snack rotation. Mode B requires physical item recount at closing.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Weekly Closing Day</label>
                <select
                  value={weeklyClosingDay}
                  onChange={(e) => setWeeklyClosingDay(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="Sunday">Sunday</option>
                  <option value="Monday">Monday</option>
                  <option value="Saturday">Saturday</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Store Currency</label>
                <input
                  type="text"
                  disabled
                  value="Indian Rupee (INR - ₹)"
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
