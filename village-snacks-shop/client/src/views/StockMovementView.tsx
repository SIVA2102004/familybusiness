import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  ArrowDownRight, 
  ArrowUpRight, 
  Package, 
  Truck, 
  RotateCcw,
  ShoppingCart,
  AlertTriangle
} from 'lucide-react';
import { apiRequest } from '../services/api';

export const StockMovementView: React.FC = () => {
  const [movements, setMovements] = useState<any[]>([]);

  const fetchMovements = async () => {
    try {
      const data = await apiRequest('/stock/movements');
      setMovements(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchMovements();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-500" />
            Inventory Stock Movement Audit Log
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Every addition, issue, sale, return, and damage recorded automatically</p>
        </div>
        <span className="text-xs text-slate-400">{movements.length} logged events</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Date & Time</th>
                <th className="py-2.5 px-3 font-semibold">Item Name</th>
                <th className="py-2.5 px-3 font-semibold">Movement Type</th>
                <th className="py-2.5 px-3 font-semibold text-center">Change Qty</th>
                <th className="py-2.5 px-3 font-semibold">Recorded By</th>
                <th className="py-2.5 px-4 font-semibold">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map(m => {
                const isPositive = m.quantity > 0;

                return (
                  <tr key={m.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(m.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-800">{m.item_name}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold capitalize bg-slate-100 text-slate-700">
                        {m.movement_type?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className={`py-3 px-3 text-center font-bold ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isPositive ? `+${m.quantity}` : m.quantity} {m.unit || 'units'}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{m.user_name}</td>
                    <td className="py-3 px-4 text-slate-500">{m.remarks || 'Stock transaction'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
