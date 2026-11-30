import React, { useState, useMemo, useEffect } from 'react';
import {
  Truck,
  MapPin,
  PackageCheck,
  Search,
  Building,
  Landmark,
  Save,
  CheckCircle2,
  Globe,
  Sliders,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatBDT } from '../../utils/formatters';
import {
  BD_DIVISIONS,
  BD_DISTRICTS,
  BD_THANAS,
  searchBangladeshLocations,
  checkIsInsideDhaka,
} from '../../data/bangladeshGeo';

export const AdminDelivery: React.FC = () => {
  const { settings, updateSettings, showToast } = useStore();

  // Settings form
  const [insideCharge, setInsideCharge] = useState(
    settings.insideDhakaDeliveryCharge ?? settings.deliveryChargeInsideDhaka ?? 70
  );
  const [outsideCharge, setOutsideCharge] = useState(
    settings.outsideDhakaDeliveryCharge ?? settings.deliveryChargeOutsideDhaka ?? 130
  );
  const [freeThreshold, setFreeThreshold] = useState(
    settings.freeShippingThreshold ?? 3000
  );
  const [isSaving, setIsSaving] = useState(false);

  // Sync inputs with real-time settings from Firestore
  useEffect(() => {
    if (settings) {
      const inside = settings.insideDhakaDeliveryCharge ?? settings.deliveryChargeInsideDhaka ?? 70;
      const outside = settings.outsideDhakaDeliveryCharge ?? settings.deliveryChargeOutsideDhaka ?? 130;
      setInsideCharge(inside);
      setOutsideCharge(outside);
      if (settings.freeShippingThreshold !== undefined) {
        setFreeThreshold(settings.freeShippingThreshold);
      }
    }
  }, [settings]);

  // Explorer states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');

  const handleSaveRates = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateSettings({
        insideDhakaDeliveryCharge: Number(insideCharge),
        outsideDhakaDeliveryCharge: Number(outsideCharge),
        deliveryChargeInsideDhaka: Number(insideCharge),
        deliveryChargeOutsideDhaka: Number(outsideCharge),
        freeShippingThreshold: Number(freeThreshold),
      });
      showToast('Delivery charges and shipping thresholds saved!', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to save settings', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Filtered districts for directory filter
  const filteredDistricts = useMemo(() => {
    if (selectedDivision === 'all') return BD_DISTRICTS;
    return BD_DISTRICTS.filter((d) => d.divisionId === selectedDivision);
  }, [selectedDivision]);

  // Search results or filtered list
  const displayThanas = useMemo(() => {
    if (searchQuery.trim()) {
      return searchBangladeshLocations(searchQuery, 40);
    }

    let list = BD_THANAS;
    if (selectedDivision !== 'all') {
      list = list.filter((t) => t.divisionId === selectedDivision);
    }
    if (selectedDistrict !== 'all') {
      list = list.filter((t) => t.districtId === selectedDistrict);
    }
    return list.slice(0, 60);
  }, [searchQuery, selectedDivision, selectedDistrict]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight flex items-center gap-2">
            <span>Delivery & Logistics / বাংলাদেশ লোকেশন ডিরেক্টরি</span>
            <span className="text-blue-500 text-lg">🚚</span>
          </h1>
          <p className="text-xs text-gray-500">
            Manage parcel delivery rates, Dhaka city zone classification, and explore complete 64 districts &amp; 600+ upazilas
          </p>
        </div>
      </div>

      {/* Delivery Zone Cards & Rate Editor */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-pink-600" />
            <span>Courier Rates & Free Shipping Configuration</span>
          </h2>
        </div>

        <form onSubmit={handleSaveRates}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-gray-50/80 p-4 rounded-xl border border-gray-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                  Inside Dhaka City (ঢাকার ভেতরে)
                </span>
                <MapPin className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-gray-500">৳</span>
                <input
                  type="number"
                  min="0"
                  value={insideCharge}
                  onChange={(e) => setInsideCharge(Number(e.target.value))}
                  className="w-full bg-white px-3 py-1.5 rounded-lg border border-gray-300 font-extrabold text-lg text-gray-900 focus:outline-none focus:border-black"
                />
              </div>
              <p className="text-[10px] text-gray-400">
                Applied automatically to DMP Metropolitan thanas
              </p>
            </div>

            <div className="bg-gray-50/80 p-4 rounded-xl border border-gray-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                  Outside Dhaka (ঢাকার বাইরে)
                </span>
                <Truck className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-gray-500">৳</span>
                <input
                  type="number"
                  min="0"
                  value={outsideCharge}
                  onChange={(e) => setOutsideCharge(Number(e.target.value))}
                  className="w-full bg-white px-3 py-1.5 rounded-lg border border-gray-300 font-extrabold text-lg text-gray-900 focus:outline-none focus:border-black"
                />
              </div>
              <p className="text-[10px] text-gray-400">
                Applied to all other districts and non-metro upazilas
              </p>
            </div>

            <div className="bg-gray-50/80 p-4 rounded-xl border border-gray-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                  Free Shipping Minimum (ফ্রি ডেলিভারি)
                </span>
                <PackageCheck className="w-4 h-4 text-amber-500" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-gray-500">৳</span>
                <input
                  type="number"
                  min="0"
                  value={freeThreshold}
                  onChange={(e) => setFreeThreshold(Number(e.target.value))}
                  className="w-full bg-white px-3 py-1.5 rounded-lg border border-gray-300 font-extrabold text-lg text-gray-900 focus:outline-none focus:border-black"
                />
              </div>
              <p className="text-[10px] text-gray-400">
                Cart total exceeding this amount unlocks free shipping
              </p>
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 px-5 py-2.5 bg-black hover:bg-gray-800 text-white font-bold text-xs rounded-full shadow-xs cursor-pointer disabled:opacity-50 transition-all"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Courier Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Bangladesh Location Directory & Autocomplete Testing Suite */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div>
            <h2 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-600" />
              <span>Bangladesh Administrative Coverage Database</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Verified dataset: 8 Divisions • 64 Districts • 600+ Upazilas &amp; Metro Thanas with Postcodes
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-lg border border-emerald-100">
              ✓ 8 Divisions
            </span>
            <span className="px-2.5 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-lg border border-blue-100">
              ✓ 64 Districts
            </span>
            <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-[10px] font-bold rounded-lg border border-purple-100">
              ✓ {BD_THANAS.length} Upazilas &amp; Thanas
            </span>
          </div>
        </div>

        {/* Live Search & Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-1">
            <label className="text-[11px] font-bold text-gray-700 block mb-1">
              Search by name (বাংলা বা ইংরেজি) or Postcode:
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="e.g. গুলশান, বাড্ডা, মিরপুর, Gulshan, 1216..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-50 pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-black"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-gray-700 block mb-1">
              Filter by Division (বিভাগ):
            </label>
            <select
              value={selectedDivision}
              onChange={(e) => {
                setSelectedDivision(e.target.value);
                setSelectedDistrict('all');
              }}
              className="w-full bg-gray-50 px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-black cursor-pointer"
            >
              <option value="all">All 8 Divisions (সব বিভাগ)</option>
              {BD_DIVISIONS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nameEn} ({d.nameBn})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-gray-700 block mb-1">
              Filter by District (জেলা):
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="w-full bg-gray-50 px-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-black cursor-pointer"
            >
              <option value="all">All Districts in Division (সব জেলা)</option>
              {filteredDistricts.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  {dist.nameEn} ({dist.nameBn})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results Table */}
        <div className="border border-gray-100 rounded-2xl overflow-hidden overflow-x-auto shadow-2xs">
          <table className="w-full text-left text-xs divide-y divide-gray-100">
            <thead className="bg-gray-50/80 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
              <tr>
                <th className="p-3">Upazila / Thana Name</th>
                <th className="p-3">Type</th>
                <th className="p-3">District &amp; Division</th>
                <th className="p-3">Postal Code</th>
                <th className="p-3">Delivery Zone</th>
                <th className="p-3">Key Unions / Wards / Areas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayThanas.map((item: any) => {
                const dist = BD_DISTRICTS.find(
                  (d) => d.id === item.districtId || d.nameEn === item.districtEn
                );
                const div = BD_DIVISIONS.find(
                  (v) => v.id === item.divisionId || v.nameEn === item.divisionEn
                );

                const isInside =
                  item.isInsideDhaka ??
                  checkIsInsideDhaka(div?.nameEn || '', dist?.nameEn || '', item.nameEn || item.thanaEn);

                const isMetro =
                  item.type === 'thana_metro' || item.id?.includes('metro') || isInside;

                const nameEn = item.nameEn || item.thanaEn;
                const nameBn = item.nameBn || item.thanaBn;
                const areas = item.unionWardAreas || item.commonAreas || [];

                return (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-3 font-bold text-gray-900">
                      <div className="flex items-center gap-2">
                        {isMetro ? (
                          <Building className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        ) : (
                          <Landmark className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        )}
                        <span>
                          {nameBn} ({nameEn})
                        </span>
                      </div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          isMetro
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {isMetro ? 'মহানগর থানা' : 'উপজেলা'}
                      </span>
                    </td>
                    <td className="p-3 text-gray-600">
                      <p className="font-semibold text-gray-900">
                        {dist?.nameBn || item.districtBn} ({dist?.nameEn || item.districtEn})
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {div?.nameBn || item.divisionBn} বিভাগ
                      </p>
                    </td>
                    <td className="p-3 font-mono font-bold text-gray-700">
                      📮 {item.postalCode}
                    </td>
                    <td className="p-3">
                      <span
                        className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full ${
                          isInside
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isInside ? 'ঢাকার ভেতরে (৳' + insideCharge + ')' : 'ঢাকার বাইরে (৳' + outsideCharge + ')'}
                      </span>
                    </td>
                    <td className="p-3 text-gray-500 max-w-xs truncate text-[11px]">
                      {areas.length > 0 ? areas.join(', ') : '—'}
                    </td>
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
