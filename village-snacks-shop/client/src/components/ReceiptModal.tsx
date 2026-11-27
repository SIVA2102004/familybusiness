import React from 'react';
import { 
  Printer, 
  Download, 
  Store, 
  CheckCircle2, 
  Calendar, 
  User, 
  Hash, 
  CreditCard,
  X
} from 'lucide-react';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  receiptNumber: string;
  date: string;
  employeeName: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    total: number;
    unit?: string;
  }>;
  subtotal: number;
  discount?: number;
  totalAmount: number;
  paymentMethod?: string;
  remarks?: string;
  shopName?: string;
  shopAddress?: string;
  shopPhone?: string;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  title,
  receiptNumber,
  date,
  employeeName,
  items,
  subtotal,
  discount = 0,
  totalAmount,
  paymentMethod,
  remarks,
  shopName = 'Shree Krishna Village Snacks & Sweets',
  shopAddress = 'Main Bazaar Chowk, Rampur Village, Dist. Kanpur, UP',
  shopPhone = '+91 98765 43210'
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200">
        {/* Modal Action Bar */}
        <div className="no-print flex items-center justify-between px-6 py-4 bg-slate-100 border-b border-slate-200">
          <span className="font-semibold text-slate-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Official Transaction Slip
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper */}
        <div className="p-8 space-y-6 text-slate-800" id="printable-receipt">
          {/* Header */}
          <div className="text-center border-b border-dashed border-slate-300 pb-5">
            <div className="w-12 h-12 bg-amber-500 text-white rounded-xl mx-auto flex items-center justify-center font-bold text-2xl shadow-md mb-2">
              <Store className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">{shopName}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{shopAddress}</p>
            <p className="text-xs text-slate-500">Ph: {shopPhone}</p>
            <div className="mt-3 inline-block px-3 py-0.5 bg-amber-50 border border-amber-200 rounded-full text-xs font-semibold text-amber-800 uppercase tracking-wider">
              {title}
            </div>
          </div>

          {/* Metadata */}
          <div className="grid grid-cols-2 gap-2 text-xs py-2 border-b border-dashed border-slate-300 text-slate-600">
            <div className="flex items-center gap-1.5">
              <Hash className="w-3.5 h-3.5 text-slate-400" />
              <span>Ref: <strong>{receiptNumber}</strong></span>
            </div>
            <div className="flex items-center gap-1.5 justify-end">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{new Date(date).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>Attendant: <strong>{employeeName}</strong></span>
            </div>
            {paymentMethod && (
              <div className="flex items-center gap-1.5 justify-end">
                <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                <span className="uppercase font-semibold text-slate-800">{paymentMethod}</span>
              </div>
            )}
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-left font-medium">
                  <th className="py-1.5">Item</th>
                  <th className="py-1.5 text-center">Qty</th>
                  <th className="py-1.5 text-right">Price</th>
                  <th className="py-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2 pr-2 font-medium text-slate-800">{it.name}</td>
                    <td className="py-2 text-center text-slate-600">{it.quantity} {it.unit || ''}</td>
                    <td className="py-2 text-right text-slate-600">₹{it.price.toFixed(2)}</td>
                    <td className="py-2 text-right font-semibold text-slate-900">₹{it.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Calculation */}
          <div className="border-t border-dashed border-slate-300 pt-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Discount Applied:</span>
                <span>- ₹{discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Net Total:</span>
              <span className="text-amber-600">₹{totalAmount.toFixed(2)}</span>
            </div>
          </div>

          {remarks && (
            <div className="text-xs bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-slate-600">
              <span className="font-semibold text-slate-700">Remarks: </span>
              {remarks}
            </div>
          )}

          {/* Footer note */}
          <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-200">
            <p>Remote Accountability & Real-Time Verified System</p>
            <p>Thank you for shopping with us! Please visit again.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
