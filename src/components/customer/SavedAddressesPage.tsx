import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { MapPin, Plus, Trash2, Check, Sparkles, Building2, Home, Truck, X } from 'lucide-react';
import { BangladeshAddressPicker, AddressFormValues } from '../common/BangladeshAddressPicker';
import { checkIsInsideDhaka } from '../../data/bangladeshGeo';

interface SavedAddressesPageProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const SavedAddressesPage: React.FC<SavedAddressesPageProps> = ({ onNavigate }) => {
  const { currentUser, addresses, addAddress, deleteAddress, setDefaultAddress, showToast } = useStore();

  const [showAddModal, setShowAddModal] = useState(false);
  const [label, setLabel] = useState('Home');
  const [recipientName, setRecipientName] = useState(currentUser?.displayName || '');
  const [phone, setPhone] = useState(currentUser?.phoneNumber || '');

  const [addressPickerValues, setAddressPickerValues] = useState<AddressFormValues>({
    division: 'Dhaka',
    district: 'Dhaka',
    thana: 'Dhanmondi',
    area: 'Dhanmondi',
    postalCode: '1205',
    addressLine: '',
  });

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();

    if (!recipientName.trim()) {
      showToast('Please enter recipient full name', 'warning');
      return;
    }

    if (!phone.trim() || phone.trim().length < 11) {
      showToast('Please enter valid 11-digit mobile number', 'warning');
      return;
    }

    if (!addressPickerValues.addressLine.trim()) {
      showToast('Please enter detailed house / street address', 'warning');
      return;
    }

    addAddress({
      label: label.trim() || 'Home',
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      addressLine: addressPickerValues.addressLine.trim(),
      area: addressPickerValues.area.trim() || addressPickerValues.thana.trim(),
      city: addressPickerValues.district.trim(),
      division: addressPickerValues.division.trim(),
      district: addressPickerValues.district.trim(),
      thana: addressPickerValues.thana.trim(),
      postalCode: addressPickerValues.postalCode.trim() || '1200',
      isDefault: addresses.length === 0,
    });

    setShowAddModal(false);
    // Reset form
    setAddressPickerValues({
      division: 'Dhaka',
      district: 'Dhaka',
      thana: 'Dhanmondi',
      area: 'Dhanmondi',
      postalCode: '1205',
      addressLine: '',
    });
    showToast('Delivery address saved to your account!', 'success');
  };

  const handleDelete = (id: string) => {
    deleteAddress(id);
    showToast('Address removed', 'info');
  };

  const handleSetDefault = (id: string) => {
    setDefaultAddress(id);
    showToast('Default delivery address updated', 'success');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-4 flex-wrap gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
            Saved Delivery Addresses
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage your home, office, and family delivery locations across Bangladesh
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-black text-white text-xs font-bold rounded-full hover:bg-gray-800 transition-all shadow-xs cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Address</span>
        </button>
      </div>

      {/* Address Cards List */}
      {addresses.length === 0 ? (
        <div className="bg-gray-50/80 rounded-3xl p-10 text-center border border-dashed border-gray-200 space-y-3">
          <div className="w-12 h-12 bg-white rounded-2xl shadow-xs flex items-center justify-center mx-auto text-gray-400">
            <MapPin className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-sm text-gray-900">No saved addresses yet</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Save your frequent delivery destinations in Dhaka or any district in Bangladesh for 1-click checkout.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="mt-2 inline-flex items-center gap-1.5 px-5 py-2 bg-black text-white text-xs font-bold rounded-full hover:bg-gray-800 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Delivery Address</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => {
            const isInside = checkIsInsideDhaka(addr.division || '', addr.district || addr.city, addr.thana || addr.area);
            return (
              <div
                key={addr.id}
                className={`bg-white rounded-2xl p-5 border shadow-xs space-y-3 relative transition-all ${
                  addr.isDefault ? 'border-black ring-1 ring-black/10' : 'border-gray-100 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-pink-50 text-pink-700 flex items-center justify-center">
                      {addr.label.toLowerCase().includes('office') ? (
                        <Building2 className="w-3.5 h-3.5" />
                      ) : (
                        <Home className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <span className="font-bold text-xs text-gray-900">{addr.label}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                        isInside ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {isInside ? 'Inside Dhaka' : 'Outside Dhaka'}
                    </span>
                    {addr.isDefault ? (
                      <span className="bg-black text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                        DEFAULT
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        className="text-[10px] text-gray-500 hover:text-black font-semibold cursor-pointer underline"
                      >
                        Set Default
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-xs text-gray-600 space-y-1">
                  <p className="font-bold text-gray-900">{addr.recipientName}</p>
                  <p className="text-gray-700">{addr.addressLine}</p>
                  <p className="text-gray-500">
                    {addr.area || addr.thana}, {addr.district || addr.city}
                    {addr.postalCode ? ` - ${addr.postalCode}` : ''}
                  </p>
                  <p className="text-gray-400 text-[11px]">
                    {addr.division ? `${addr.division} Division, ` : ''}Bangladesh
                  </p>
                  <p className="text-gray-600 font-mono text-[11px] pt-1">
                    📞 {addr.phone}
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
                  <span className="text-[10px] text-gray-400">
                    {isInside ? 'Regular Courier ৳70' : 'District Courier ৳130'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(addr.id)}
                    className="text-gray-400 hover:text-red-600 p-1 transition-colors cursor-pointer"
                    title="Delete Address"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Address Modal with BangladeshAddressPicker */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-xl w-full shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-pink-600" />
                  <span>Add Delivery Destination / নতুন ঠিকানা যোগ করুন</span>
                </h3>
                <p className="text-[11px] text-gray-500">
                  Search by area name or select Division & District
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddAddress} className="space-y-4 text-xs">
              {/* Recipient Details & Label */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">
                    Label (লেবেল) *
                  </label>
                  <select
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    className="w-full bg-gray-50 px-3 py-2 rounded-xl border border-gray-200 font-semibold"
                  >
                    <option value="Home">Home (বাসা)</option>
                    <option value="Office">Office (অফিস)</option>
                    <option value="Family">Family (পরিবার)</option>
                    <option value="Other">Other (অন্যান্য)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">
                    Recipient Name (প্রাপকের নাম) *
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Sadia Rahman"
                    className="w-full bg-gray-50 px-3 py-2 rounded-xl border border-gray-200"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">
                    Phone (মোবাইল নম্বর) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full bg-gray-50 px-3 py-2 rounded-xl border border-gray-200 font-mono"
                  />
                </div>
              </div>

              {/* Bangladesh Address Autocomplete & Cascading Component */}
              <div className="pt-2 border-t border-gray-100">
                <BangladeshAddressPicker
                  values={addressPickerValues}
                  onChange={(updates) =>
                    setAddressPickerValues((prev) => ({ ...prev, ...updates }))
                  }
                  required
                />
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-200 rounded-full font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-black text-white font-bold rounded-full hover:bg-gray-800 transition-colors shadow-xs cursor-pointer"
                >
                  Save Address / ঠিকানা সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
