import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  ShieldCheck, 
  Percent, 
  IndianRupee, 
  Briefcase,
  UserPlus
} from 'lucide-react';
import { Partner } from '../types';
import { apiRequest } from '../services/api';

export const PartnersView: React.FC = () => {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [showPartnerModal, setShowPartnerModal] = useState(false);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);

  // New Partner Form
  const [pName, setPName] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pUser, setPUser] = useState('');
  const [pPass, setPPass] = useState('password123');
  const [pPhone, setPPhone] = useState('');
  const [pShare, setPShare] = useState('25');

  // New Employee Form
  const [eName, setEName] = useState('');
  const [eUser, setEUser] = useState('');
  const [ePass, setEPass] = useState('password123');
  const [ePhone, setEPhone] = useState('');

  const fetchUsers = async () => {
    try {
      const pData = await apiRequest('/users/partners');
      const eData = await apiRequest('/users/employees');
      setPartners(pData);
      setEmployees(eData);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/users/partners', {
        method: 'POST',
        body: JSON.stringify({
          name: pName,
          email: pEmail,
          username: pUser,
          password: pPass,
          phone: pPhone,
          profit_share: parseFloat(pShare) || 0
        })
      });
      setShowPartnerModal(false);
      setPName('');
      setPEmail('');
      setPUser('');
      fetchUsers();
      alert('Partner account successfully registered.');
    } catch (err: any) {
      alert(err.message || 'Error creating partner account');
    }
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/users/employees', {
        method: 'POST',
        body: JSON.stringify({
          name: eName,
          username: eUser,
          password: ePass,
          phone: ePhone
        })
      });
      setShowEmployeeModal(false);
      setEName('');
      setEUser('');
      fetchUsers();
      alert('Employee account successfully added.');
    } catch (err: any) {
      alert(err.message || 'Error adding employee');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 text-xs text-indigo-900 flex items-start gap-3">
        <Users className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Partnership & Ownership Governance:</span>
          <p className="mt-0.5">
            This village snacks shop is operated by multiple brothers as co-partners. 
            All partners have remote monitoring privileges across reports, transactions, and closing approvals.
          </p>
        </div>
      </div>

      {/* Partners List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Partners (Brothers) Accounts</h3>
            <p className="text-xs text-slate-400 mt-0.5">Co-owners with administrative & approval rights</p>
          </div>
          <button
            onClick={() => setShowPartnerModal(true)}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Partner Brother
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Partner Name</th>
                <th className="py-2.5 px-3 font-semibold">Username / Email</th>
                <th className="py-2.5 px-3 font-semibold">Contact</th>
                <th className="py-2.5 px-3 font-semibold text-center">Profit Share %</th>
                <th className="py-2.5 px-3 font-semibold text-center">Role</th>
                <th className="py-2.5 px-4 font-semibold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partners.map(p => (
                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-800">{p.name}</td>
                  <td className="py-3 px-3 text-slate-600">
                    <div>{p.username}</div>
                    <div className="text-[10px] text-slate-400">{p.email}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">{p.phone || '+91 98765 00000'}</td>
                  <td className="py-3 px-3 text-center font-bold text-indigo-700 bg-indigo-50/30">
                    {p.profit_share}%
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 uppercase">
                      Co-Partner
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Active
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Employees List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Shop Operating Staff & Attendants</h3>
            <p className="text-xs text-slate-400 mt-0.5">Staff with counter operation and closing submission rights</p>
          </div>
          <button
            onClick={() => setShowEmployeeModal(true)}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Attendant
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Employee Name</th>
                <th className="py-2.5 px-3 font-semibold">Username</th>
                <th className="py-2.5 px-3 font-semibold">Phone</th>
                <th className="py-2.5 px-3 font-semibold text-center">Assigned Role</th>
                <th className="py-2.5 px-4 font-semibold text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {employees.map(e => (
                <tr key={e.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-800">{e.name}</td>
                  <td className="py-3 px-3 text-slate-600">{e.username}</td>
                  <td className="py-3 px-3 text-slate-600">{e.phone || '+91 98765 44444'}</td>
                  <td className="py-3 px-3 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                      Shop Operator
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Active
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Partner Modal */}
      {showPartnerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-800 text-base mb-3">Add Partner Brother Account</h3>

            <form onSubmit={handleAddPartner} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dinesh Sharma (Partner)"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="dinesh"
                    value={pUser}
                    onChange={(e) => setPUser(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={pPass}
                    onChange={(e) => setPPass(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="dinesh@villagesnacks.com"
                  value={pEmail}
                  onChange={(e) => setPEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mobile</label>
                  <input
                    type="tel"
                    placeholder="+91..."
                    value={pPhone}
                    onChange={(e) => setPPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Profit Share %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={pShare}
                    onChange={(e) => setPShare(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPartnerModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl"
                >
                  Create Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {showEmployeeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-slate-800 text-base mb-3">Add Shop Attendant</h3>

            <form onSubmit={handleAddEmployee} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shyamu Kumar"
                  value={eName}
                  onChange={(e) => setEName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="shyamu"
                    value={eUser}
                    onChange={(e) => setEUser(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Password *</label>
                  <input
                    type="password"
                    required
                    value={ePass}
                    onChange={(e) => setEPass(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile</label>
                <input
                  type="tel"
                  placeholder="+91..."
                  value={ePhone}
                  onChange={(e) => setEPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowEmployeeModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl"
                >
                  Create Attendant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
