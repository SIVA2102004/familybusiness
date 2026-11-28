import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  Filter, 
  Tag, 
  Package, 
  AlertTriangle, 
  CheckCircle2, 
  Edit3, 
  X,
  Sliders,
  DollarSign,
  Trash2
} from 'lucide-react';
import { Item, Category } from '../types';
import { apiRequest } from '../services/api';

interface InventoryViewProps {
  items: Item[];
  categories: Category[];
  isOwner: boolean;
  onRefresh: () => void;
  onAddToCart?: (item: Item, qty: number) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  items,
  categories,
  isOwner,
  onRefresh,
  onAddToCart
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedClassification, setSelectedClassification] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [adjustingItem, setAdjustingItem] = useState<Item | null>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustType, setAdjustType] = useState('purchase');
  const [adjustRemarks, setAdjustRemarks] = useState('');

  // Form State
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formPhoto, setFormPhoto] = useState('');
  const [formBarcode, setFormBarcode] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formPPrice, setFormPPrice] = useState('');
  const [formSPrice, setFormSPrice] = useState('');
  const [formStock, setFormStock] = useState('0');
  const [formUnit, setFormUnit] = useState('packet');
  const [formPiecesPerPack, setFormPiecesPerPack] = useState('1');
  const [formThreshold, setFormThreshold] = useState('10');
  const [formSupplier, setFormSupplier] = useState('');
  const [formClassification, setFormClassification] = useState<'important_daily' | 'weekly' | 'other'>('weekly');

  const openAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory(categories[0]?.id || '');
    setFormPhoto('');
    setFormBarcode('');
    setFormDesc('');
    setFormPPrice('0');
    setFormSPrice('0');
    setFormStock('20');
    setFormUnit('packet');
    setFormPiecesPerPack('1');
    setFormThreshold('10');
    setFormSupplier('');
    setFormClassification('weekly');
    setShowAddModal(true);
  };

  const openEditModal = (item: Item) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormCategory(item.category_id || '');
    setFormPhoto(item.photo_url || '');
    setFormBarcode(item.barcode || '');
    setFormDesc(item.description || '');
    setFormPPrice(item.purchase_price.toString());
    setFormSPrice(item.selling_price.toString());
    setFormStock(item.current_stock.toString());
    setFormUnit(item.unit || 'packet');
    setFormPiecesPerPack((item.pieces_per_packet || 1).toString());
    setFormThreshold(item.stock_threshold.toString());
    setFormSupplier(item.supplier_name || '');
    setFormClassification(item.classification);
    setShowAddModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: formName,
        category_id: formCategory,
        photo_url: formPhoto,
        barcode: formBarcode,
        description: formDesc,
        purchase_price: parseFloat(formPPrice) || 0,
        selling_price: parseFloat(formSPrice) || 0,
        initial_stock: parseInt(formStock) || 0,
        current_stock: parseInt(formStock) || 0,
        unit: formUnit,
        pieces_per_packet: parseInt(formPiecesPerPack) || 1,
        stock_threshold: parseInt(formThreshold) || 10,
        supplier_name: formSupplier,
        classification: formClassification
      };

      if (editingItem) {
        await apiRequest(`/items/${editingItem.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest('/items', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      setShowAddModal(false);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error saving item');
    }
  };

  const handleDeleteItem = async (item: Item) => {
    if (!confirm(`Are you sure you want to delete "${item.name}" from inventory?`)) return;
    try {
      await apiRequest(`/items/${item.id}`, { method: 'DELETE' });
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to delete item');
    }
  };

  const handleStockAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingItem) return;

    try {
      await apiRequest(`/items/${adjustingItem.id}/adjust-stock`, {
        method: 'POST',
        body: JSON.stringify({
          adjustment_quantity: parseInt(adjustQty),
          movement_type: adjustType,
          remarks: adjustRemarks
        })
      });
      setAdjustingItem(null);
      setAdjustQty('');
      setAdjustRemarks('');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Failed to adjust stock');
    }
  };

  // Filter items
  const filteredItems = items.filter(it => {
    const matchesSearch = it.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (it.supplier_name && it.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCat = selectedCategory === 'all' || it.category_id === selectedCategory;
    const matchesClass = selectedClassification === 'all' || it.classification === selectedClassification;
    return matchesSearch && matchesCat && matchesClass;
  });

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search snacks, sweets, or items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-hidden"
          >
            <option value="all">All Categories</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={selectedClassification}
            onChange={(e) => setSelectedClassification(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-hidden"
          >
            <option value="all">All Classifications</option>
            <option value="important_daily">Important Daily Items</option>
            <option value="weekly">Weekly Account Items</option>
            <option value="other">Other Items</option>
          </select>

          {isOwner && (
            <button
              onClick={openAddModal}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          )}
        </div>
      </div>

      {/* Grid of Product Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {filteredItems.map(item => {
          const isLowStock = item.current_stock <= item.stock_threshold && item.current_stock > 0;
          const isOutOfStock = item.current_stock <= 0;

          return (
            <div 
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all overflow-hidden flex flex-col group"
            >
              {/* Product Image */}
              <div className="h-44 bg-slate-100 relative overflow-hidden">
                <img
                  src={item.photo_url || 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=500&auto=format&fit=crop&q=60'}
                  alt={item.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {/* Badges */}
                <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs uppercase tracking-wider ${
                    item.classification === 'important_daily'
                      ? 'bg-purple-600 text-white'
                      : 'bg-blue-600 text-white'
                  }`}>
                    {item.classification === 'important_daily' ? 'Important Daily' : 'Weekly Account'}
                  </span>
                </div>

                <div className="absolute top-2.5 right-2.5">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${
                    isOutOfStock
                      ? 'bg-rose-500 text-white'
                      : isLowStock
                      ? 'bg-amber-500 text-white'
                      : 'bg-emerald-500 text-white'
                  }`}>
                    {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'In Stock'}
                  </span>
                </div>
              </div>

              {/* Card Details */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">
                    {item.category_name || 'Snacks'}
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm line-clamp-2 mt-0.5" title={item.name}>
                    {item.name}
                  </h4>
                  {item.description && (
                    <p className="text-slate-400 text-xs line-clamp-1 mt-0.5">{item.description}</p>
                  )}
                </div>

                {/* Pricing & Stock Stats */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-slate-400 text-[10px]">Selling Price</div>
                    <div className="text-base font-bold text-slate-900">₹{item.selling_price.toFixed(2)}</div>
                    {isOwner && (
                      <div className="text-[10px] text-slate-400">Cost: ₹{item.purchase_price.toFixed(2)}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-slate-400 text-[10px]">Available</div>
                    <div className={`font-bold ${isOutOfStock ? 'text-rose-600' : 'text-slate-800'}`}>
                      {item.current_stock} <span className="text-[10px] font-normal text-slate-400">{item.unit}</span>
                    </div>
                    {item.pieces_per_packet && item.pieces_per_packet > 1 ? (
                      <div className="text-[10px] text-indigo-600 font-semibold mt-0.5">
                        ({item.pieces_per_packet} pcs/pack = {item.current_stock * item.pieces_per_packet} pcs)
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 flex items-center gap-2">
                  {onAddToCart && (
                    <button
                      onClick={() => onAddToCart(item, 1)}
                      disabled={isOutOfStock}
                      className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Cart
                    </button>
                  )}

                  {isOwner && (
                    <>
                      <button
                        onClick={() => openEditModal(item)}
                        className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors cursor-pointer"
                        title="Edit Item details"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setAdjustingItem(item)}
                        className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition-colors cursor-pointer"
                        title="Adjust Stock"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item)}
                        className="p-2 border border-rose-200 hover:bg-rose-50 text-rose-600 rounded-xl transition-colors cursor-pointer"
                        title="Delete Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-base">
                {editingItem ? 'Edit Product Item' : 'Add New Snacks/Sweets Item'}
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Pure Ghee Kaju Katli (Item A)"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Classification *</label>
                  <select
                    value={formClassification}
                    onChange={(e) => setFormClassification(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-medium text-amber-700 bg-amber-50/50"
                  >
                    <option value="important_daily">Important Daily Item (Reconciled Daily)</option>
                    <option value="weekly">Weekly Account Item (Accounted at Weekend)</option>
                    <option value="other">Other Item</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Selling Price (INR) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formSPrice}
                    onChange={(e) => setFormSPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Purchase / Cost Price (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formPPrice}
                    onChange={(e) => setFormPPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {editingItem ? 'Current Stock Quantity *' : 'Initial Stock Quantity *'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-slate-900 bg-amber-50/20"
                  />
                  <span className="text-[10px] text-slate-400">Total available stock packets/units</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Items Contained in 1 Packet/Box *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formPiecesPerPack}
                    onChange={(e) => setFormPiecesPerPack(e.target.value)}
                    placeholder="e.g. 10, 20 pieces"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-indigo-700 bg-indigo-50/20"
                  />
                  <span className="text-[10px] text-slate-400">Number of pieces inside 1 packet</span>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit of Measurement</label>
                  <input
                    type="text"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    placeholder="packet, box, bundle, kg"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Photo URL (Online Image link)</label>
                  <input
                    type="url"
                    value={formPhoto}
                    onChange={(e) => setFormPhoto(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-800 text-base mb-1">Adjust Inventory Stock</h3>
            <p className="text-xs text-slate-500 mb-4">
              Current stock of <strong>{adjustingItem.name}</strong>: {adjustingItem.current_stock} {adjustingItem.unit}
            </p>

            <form onSubmit={handleStockAdjustment} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adjustment Type</label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                >
                  <option value="purchase">Stock Restock / Purchase (+)</option>
                  <option value="damage">Damaged / Expired (-)</option>
                  <option value="adjustment">Audit Count Correction (+/-)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quantity (Positive or Negative)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 10 or -5"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Audit Remarks</label>
                <input
                  type="text"
                  placeholder="Reason for adjustment"
                  value={adjustRemarks}
                  onChange={(e) => setAdjustRemarks(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustingItem(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl"
                >
                  Confirm Stock Change
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
