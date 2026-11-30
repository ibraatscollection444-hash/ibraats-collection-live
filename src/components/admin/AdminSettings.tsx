import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Settings, Save, CheckCircle2, ShieldCheck, Truck, Phone, Mail } from 'lucide-react';
import { AdminBankSettings } from './AdminBankSettings';
import { StoreLogoManager } from './StoreLogoManager';

export const AdminSettings: React.FC = () => {
  const { settings, updateSettings, showToast } = useStore();

  const [storeName, setStoreName] = useState(settings.storeName || "Ibraat's Collection");
  const [storeDescription, setStoreDescription] = useState(settings.storeDescription || '');
  const [phone, setPhone] = useState(settings.phone || '01639201444');
  const [email, setEmail] = useState(settings.email || 'ibraatscollection444@gmail.com');
  const [address, setAddress] = useState(settings.address || 'Basumati Bazar, Vatara, Dhaka 1212, Bangladesh');
  const [announcementText, setAnnouncementText] = useState(settings.announcementText || '');
  const [deliveryChargeInsideDhaka, setDeliveryChargeInsideDhaka] = useState(
    settings.deliveryChargeInsideDhaka ?? settings.insideDhakaDeliveryCharge ?? 60
  );
  const [deliveryChargeOutsideDhaka, setDeliveryChargeOutsideDhaka] = useState(
    settings.deliveryChargeOutsideDhaka ?? settings.outsideDhakaDeliveryCharge ?? 120
  );
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(settings.freeShippingThreshold ?? 3000);

  // Reactively populate input fields when real-time settings load or update from Firestore
  useEffect(() => {
    if (settings) {
      if (settings.storeName) setStoreName(settings.storeName);
      if (settings.storeDescription !== undefined) setStoreDescription(settings.storeDescription);
      if (settings.phone) setPhone(settings.phone);
      if (settings.email) setEmail(settings.email);
      if (settings.address) setAddress(settings.address);
      if (settings.announcementText !== undefined) setAnnouncementText(settings.announcementText);
      const inside = settings.deliveryChargeInsideDhaka ?? settings.insideDhakaDeliveryCharge ?? 60;
      const outside = settings.deliveryChargeOutsideDhaka ?? settings.outsideDhakaDeliveryCharge ?? 120;
      setDeliveryChargeInsideDhaka(inside);
      setDeliveryChargeOutsideDhaka(outside);
      if (settings.freeShippingThreshold !== undefined) setFreeShippingThreshold(settings.freeShippingThreshold);
    }
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    // Enforce prompt rule: store name must always be "Ibraat's Collection"
    const validStoreName = storeName.includes("Ibraat's Collection") ? storeName : "Ibraat's Collection";

    updateSettings({
      storeName: validStoreName,
      storeDescription,
      phone,
      email,
      address,
      announcementText,
      deliveryChargeInsideDhaka: Number(deliveryChargeInsideDhaka),
      insideDhakaDeliveryCharge: Number(deliveryChargeInsideDhaka),
      deliveryChargeOutsideDhaka: Number(deliveryChargeOutsideDhaka),
      outsideDhakaDeliveryCharge: Number(deliveryChargeOutsideDhaka),
      freeShippingThreshold: Number(freeShippingThreshold),
    });

    showToast('Store settings saved successfully', 'success');
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
          Store Configuration & Logistics
        </h1>
        <p className="text-xs text-gray-500">
          Manage store branding, contact details, and Bangladesh delivery fees
        </p>
      </div>

      {/* Clearly Visible Store Logo & Branding Management Section */}
      <StoreLogoManager />

      <form onSubmit={handleSave} className="space-y-6">
        {/* General Store Identity */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-black" />
            <span>Store Identity</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold text-gray-700 block mb-1">Official Store Name</label>
              <input
                type="text"
                required
                value={storeName}
                onChange={e => setStoreName(e.target.value)}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 font-bold text-gray-900"
              />
              <p className="text-[10px] text-gray-400 mt-1">Official brand: Ibraat&apos;s Collection</p>
            </div>

            <div>
              <label className="font-bold text-gray-700 block mb-1">Currency Code</label>
              <input
                type="text"
                disabled
                value="BDT (৳) - Bangladesh Taka"
                className="w-full bg-gray-100 p-2.5 rounded-xl border border-gray-200 font-bold text-gray-500 cursor-not-allowed"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-gray-700 block mb-1">Tagline & Description</label>
              <input
                type="text"
                value={storeDescription}
                onChange={e => setStoreDescription(e.target.value)}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-gray-700 block mb-1">Top Announcement Bar Text</label>
              <input
                type="text"
                value={announcementText}
                onChange={e => setAnnouncementText(e.target.value)}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200"
              />
            </div>
          </div>
        </div>

        {/* Bangladesh Shipping & Courier Rates */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-black" />
            <span>Delivery & Courier Charges (BDT)</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="font-bold text-gray-700 block mb-1">Inside Dhaka Fee (৳)</label>
              <input
                type="number"
                required
                value={deliveryChargeInsideDhaka}
                onChange={e => setDeliveryChargeInsideDhaka(Number(e.target.value))}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 font-bold"
              />
              <p className="text-[10px] text-gray-400 mt-1">Default: ৳60 standard rate</p>
            </div>

            <div>
              <label className="font-bold text-gray-700 block mb-1">Outside Dhaka Fee (৳)</label>
              <input
                type="number"
                required
                value={deliveryChargeOutsideDhaka}
                onChange={e => setDeliveryChargeOutsideDhaka(Number(e.target.value))}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 font-bold"
              />
              <p className="text-[10px] text-gray-400 mt-1">Default: ৳120 standard rate</p>
            </div>

            <div>
              <label className="font-bold text-gray-700 block mb-1">Free Delivery Threshold (৳)</label>
              <input
                type="number"
                required
                value={freeShippingThreshold}
                onChange={e => setFreeShippingThreshold(Number(e.target.value))}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 font-bold"
              />
              <p className="text-[10px] text-gray-400 mt-1">Orders &ge; this get free shipping</p>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-900 flex items-center gap-1.5">
            <Phone className="w-4 h-4 text-black" />
            <span>Store Contact & Support Information</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-bold text-gray-700 block mb-1">Helpline Phone Number</label>
              <input
                type="text"
                required
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200 font-mono"
              />
            </div>

            <div>
              <label className="font-bold text-gray-700 block mb-1">Customer Support Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-bold text-gray-700 block mb-1">Store Address (Dhaka)</label>
              <input
                type="text"
                required
                value={address}
                onChange={e => setAddress(e.target.value)}
                className="w-full bg-gray-50 p-2.5 rounded-xl border border-gray-200"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-3 bg-black hover:bg-gray-800 text-white font-bold rounded-full text-xs shadow-xs transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>

      {/* Dedicated Bank Transfer Settings Section */}
      <AdminBankSettings />
    </div>
  );
};
