import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MapPin,
  Search,
  Check,
  ChevronDown,
  Sparkles,
  Truck,
  Edit3,
  X,
  Building,
  Landmark,
} from 'lucide-react';
import {
  BD_DIVISIONS,
  BD_DISTRICTS,
  searchBangladeshLocations,
  getDistrictsByDivision,
  getThanasByDistrict,
  getAreasByThana,
  checkIsInsideDhaka,
  LocationSuggestion,
} from '../../data/bangladeshGeo';
import { useStore } from '../../context/StoreContext';

export interface AddressFormValues {
  division: string;
  district: string;
  thana: string;
  area: string;
  postalCode: string;
  addressLine: string;
}

interface BangladeshAddressPickerProps {
  values: AddressFormValues;
  onChange: (updates: Partial<AddressFormValues>) => void;
  onShippingLocationChange?: (location: 'inside-dhaka' | 'outside-dhaka') => void;
  disabled?: boolean;
  required?: boolean;
}

export const BangladeshAddressPicker: React.FC<BangladeshAddressPickerProps> = ({
  values,
  onChange,
  onShippingLocationChange,
  disabled = false,
  required = true,
}) => {
  const { settings } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isManualMode, setIsManualMode] = useState(false);
  const [lastSelectedNotice, setLastSelectedNotice] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const insideCharge = settings?.insideDhakaDeliveryCharge ?? 70;
  const outsideCharge = settings?.outsideDhakaDeliveryCharge ?? 130;

  // Active cascading options
  const availableDistricts = useMemo(
    () => getDistrictsByDivision(values.division),
    [values.division]
  );

  const availableThanas = useMemo(
    () => getThanasByDistrict(values.district),
    [values.district]
  );

  const recommendedAreas = useMemo(
    () => getAreasByThana(values.thana),
    [values.thana]
  );

  // Handle Autocomplete Search in Real-Time
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      setIsDropdownOpen(false);
      return;
    }

    const matches = searchBangladeshLocations(searchQuery, 10);
    setSuggestions(matches);
    setIsDropdownOpen(matches.length > 0);
  }, [searchQuery]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync shipping location whenever division, district, or thana changes
  useEffect(() => {
    if (onShippingLocationChange) {
      const isInside = checkIsInsideDhaka(values.division, values.district, values.thana);
      onShippingLocationChange(isInside ? 'inside-dhaka' : 'outside-dhaka');
    }
  }, [values.division, values.district, values.thana, onShippingLocationChange]);

  const handleSelectSuggestion = (suggestion: LocationSuggestion) => {
    const isInside = suggestion.isInsideDhaka;

    onChange({
      division: suggestion.divisionEn,
      district: suggestion.districtEn,
      thana: suggestion.thanaEn,
      area: suggestion.areaEn,
      postalCode: suggestion.postalCode,
    });

    if (onShippingLocationChange) {
      onShippingLocationChange(isInside ? 'inside-dhaka' : 'outside-dhaka');
    }

    const typeText = suggestion.type === 'thana_metro' ? 'মহানগর থানা' : 'উপজেলা';
    setLastSelectedNotice(
      `✓ নির্বাচিত: ${suggestion.areaBn} (${typeText}, জেলা: ${suggestion.districtBn}) • ${
        isInside ? `ঢাকা সিটি (৳${insideCharge})` : `ঢাকার বাইরে (৳${outsideCharge})`
      }`
    );
    setTimeout(() => setLastSelectedNotice(null), 4500);

    setSearchQuery('');
    setIsDropdownOpen(false);
  };

  const handleQuickChipClick = (queryText: string) => {
    setSearchQuery(queryText);
    const matches = searchBangladeshLocations(queryText, 10);
    setSuggestions(matches);
    setIsDropdownOpen(true);
  };

  const handleDivisionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newDivision = e.target.value;
    const districts = getDistrictsByDivision(newDivision);
    const firstDistrict = districts[0]?.nameEn || '';
    const thanas = getThanasByDistrict(firstDistrict);
    const firstThana = thanas[0]?.nameEn || '';
    const postal = thanas[0]?.postalCode || '';

    onChange({
      division: newDivision,
      district: firstDistrict,
      thana: firstThana,
      area: firstThana,
      postalCode: postal,
    });
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newDistrict = e.target.value;
    const thanas = getThanasByDistrict(newDistrict);
    const firstThana = thanas[0]?.nameEn || '';
    const postal = thanas[0]?.postalCode || '';

    onChange({
      district: newDistrict,
      thana: firstThana,
      area: firstThana,
      postalCode: postal,
    });
  };

  const handleThanaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newThana = e.target.value;
    const found = availableThanas.find((t) => t.nameEn === newThana);
    const areas = found?.unionWardAreas || found?.commonAreas || [];
    const firstArea = areas.length > 0 ? areas[0] : newThana;

    onChange({
      thana: newThana,
      area: firstArea,
      postalCode: found?.postalCode || values.postalCode,
    });
  };

  const isCurrentInsideDhaka = checkIsInsideDhaka(values.division, values.district, values.thana);

  return (
    <div className="space-y-4">
      {/* 1. Fast Smart Autocomplete Bar */}
      <div className="relative" ref={dropdownRef}>
        <div className="flex items-center justify-between mb-1.5">
          <label className="font-extrabold text-xs text-gray-800 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-pink-600" />
            <span>Smart Location Search / এলাকা খুঁজুন (Auto-Complete)</span>
          </label>
          <button
            type="button"
            onClick={() => setIsManualMode(!isManualMode)}
            className="text-[11px] font-semibold text-rose-700 hover:text-rose-900 flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Edit3 className="w-3 h-3" />
            <span>{isManualMode ? 'Use Step-by-Step Select' : 'Manual Entry / ম্যানুয়াল'}</span>
          </button>
        </div>

        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && suggestions.length > 0) {
                e.preventDefault();
                handleSelectSuggestion(suggestions[0]);
              }
            }}
            onFocus={() => {
              if (suggestions.length > 0) {
                setIsDropdownOpen(true);
              } else if (searchQuery.trim()) {
                const matches = searchBangladeshLocations(searchQuery, 10);
                setSuggestions(matches);
                setIsDropdownOpen(matches.length > 0);
              }
            }}
            disabled={disabled}
            placeholder="Type any area, thana, upazila, district or post code (e.g. মিরপুর, ধানমন্ডি, গুলশান, বাড্ডা, Gulshan, চট্টগ্রাম, বগুড়া, সিলেট, 1216)..."
            className="w-full pl-10 pr-9 py-2.5 bg-gray-50/80 hover:bg-white focus:bg-white text-xs text-gray-900 rounded-xl border border-gray-200 focus:border-black focus:ring-1 focus:ring-black outline-none transition-all placeholder:text-gray-400 shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSuggestions([]);
                setIsDropdownOpen(false);
              }}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Quick Location Chips */}
        <div className="flex items-center gap-1.5 flex-wrap mt-2">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Quick:</span>
          {[
            { label: 'মিরপুর (Mirpur)', query: 'মিরপুর' },
            { label: 'ধানমন্ডি (Dhanmondi)', query: 'ধানমন্ডি' },
            { label: 'গুলশান (Gulshan)', query: 'গুলশান' },
            { label: 'উত্তরা (Uttara)', query: 'উত্তরা' },
            { label: 'বাড্ডা (Badda)', query: 'বাড্ডা' },
            { label: 'চট্টগ্রাম (Chattogram)', query: 'চট্টগ্রাম' },
            { label: 'সিলেট (Sylhet)', query: 'সিলেট' },
            { label: 'বগুড়া (Bogura)', query: 'বগুড়া' },
            { label: 'খুলনা (Khulna)', query: 'খুলনা' },
            { label: 'রাজশাহী (Rajshahi)', query: 'রাজশাহী' },
          ].map((chip) => (
            <button
              key={chip.query}
              type="button"
              onClick={() => handleQuickChipClick(chip.query)}
              className="text-[10px] font-semibold px-2 py-0.5 bg-gray-100 hover:bg-pink-100 hover:text-pink-800 rounded-md text-gray-600 transition-colors cursor-pointer"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Autocomplete Dropdown List */}
        {isDropdownOpen && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-2xl border border-gray-200/90 shadow-xl max-h-76 overflow-y-auto z-50 divide-y divide-gray-100">
            <div className="p-2.5 bg-gray-50 text-[10px] font-bold text-gray-500 uppercase tracking-wider flex items-center justify-between">
              <span>Matching Bangladesh Locations ({suggestions.length})</span>
              <span>Click to auto-fill</span>
            </div>
            {suggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="w-full text-left p-3 hover:bg-pink-50/50 transition-colors flex items-start justify-between gap-3 group cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-6 h-6 rounded-lg bg-pink-100/70 text-pink-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-pink-600 group-hover:text-white transition-colors">
                    {item.type === 'thana_metro' ? (
                      <Building className="w-3.5 h-3.5" />
                    ) : (
                      <Landmark className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold text-gray-900 truncate">
                        {item.areaBn} / {item.areaEn}
                      </p>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${
                          item.type === 'thana_metro'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {item.type === 'thana_metro' ? 'মহানগর থানা' : 'উপজেলা'}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 truncate">
                      {item.thanaBn}, {item.districtBn}, {item.divisionBn} বিভাগ
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0 gap-1">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 bg-gray-100 text-gray-700 rounded-md">
                    📮 {item.postalCode}
                  </span>
                  <span
                    className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${
                      item.isInsideDhaka
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.isInsideDhaka ? 'ঢাকার ভেতরে' : 'ঢাকার বাইরে'}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Selected notice toast banner */}
        {lastSelectedNotice && (
          <div className="mt-2 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold rounded-xl flex items-center gap-1.5 animate-fadeIn">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{lastSelectedNotice}</span>
          </div>
        )}
      </div>

      {/* Selected Location Pill / Delivery Badge */}
      <div className="p-3 bg-gray-50/90 rounded-2xl border border-gray-200/80 flex items-center justify-between flex-wrap gap-2 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center shrink-0">
            <Truck className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase block">Delivery Zone</span>
            <span className="font-extrabold text-gray-900">
              {isCurrentInsideDhaka ? 'Inside Dhaka City (ঢাকার ভেতরে)' : 'Outside Dhaka (ঢাকার বাইরে)'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-gray-600">
            {values.area || values.thana || 'Area'}, {values.district || 'District'}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
              isCurrentInsideDhaka
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-blue-100 text-blue-800'
            }`}
          >
            {isCurrentInsideDhaka
              ? `Dhaka City Courier: ৳${insideCharge}`
              : `Nationwide Courier: ৳${outsideCharge}`}
          </span>
        </div>
      </div>

      {/* 2. Structured Cascading Fields (Division -> District -> Thana/Upazila -> Union/Ward/Area -> Postcode) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {/* Division */}
        <div>
          <label className="font-bold text-gray-700 block mb-1">
            1. Division / বিভাগ {required && <span className="text-red-500">*</span>}
          </label>
          {isManualMode ? (
            <input
              type="text"
              required={required}
              disabled={disabled}
              value={values.division}
              onChange={(e) => onChange({ division: e.target.value })}
              placeholder="e.g. Dhaka"
              className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
            />
          ) : (
            <div className="relative">
              <select
                required={required}
                disabled={disabled}
                value={values.division}
                onChange={handleDivisionChange}
                className="w-full appearance-none bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pr-8 cursor-pointer"
              >
                {BD_DIVISIONS.map((div) => (
                  <option key={div.id} value={div.nameEn}>
                    {div.nameEn} ({div.nameBn})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>

        {/* District */}
        <div>
          <label className="font-bold text-gray-700 block mb-1">
            2. District / জেলা {required && <span className="text-red-500">*</span>}
          </label>
          {isManualMode ? (
            <input
              type="text"
              required={required}
              disabled={disabled}
              value={values.district}
              onChange={(e) => onChange({ district: e.target.value })}
              placeholder="e.g. Dhaka, Gazipur, Chattogram"
              className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
            />
          ) : (
            <div className="relative">
              <select
                required={required}
                disabled={disabled}
                value={values.district}
                onChange={handleDistrictChange}
                className="w-full appearance-none bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pr-8 cursor-pointer"
              >
                {availableDistricts.map((dist) => (
                  <option key={dist.id} value={dist.nameEn}>
                    {dist.nameEn} ({dist.nameBn})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>

        {/* Thana / Upazila */}
        <div>
          <label className="font-bold text-gray-700 block mb-1">
            3. Upazila / Metro Thana (উপজেলা / মহানগর থানা) {required && <span className="text-red-500">*</span>}
          </label>
          {isManualMode || availableThanas.length === 0 ? (
            <input
              type="text"
              required={required}
              disabled={disabled}
              value={values.thana}
              onChange={(e) =>
                onChange({ thana: e.target.value, area: values.area || e.target.value })
              }
              placeholder="e.g. Mirpur, Dhanmondi, Savar"
              className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
            />
          ) : (
            <div className="relative">
              <select
                required={required}
                disabled={disabled}
                value={values.thana}
                onChange={handleThanaChange}
                className="w-full appearance-none bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black pr-8 cursor-pointer"
              >
                {availableThanas.map((th) => (
                  <option key={th.id} value={th.nameEn}>
                    {th.nameEn} ({th.nameBn}) - {th.type === 'thana_metro' ? 'মহানগর থানা' : 'উপজেলা'}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>

        {/* Area / Union / Ward */}
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between mb-1">
            <label className="font-bold text-gray-700">
              4. Union / Ward / Area (ইউনিয়ন / ওয়ার্ড / পরিচিত এলাকা) {required && <span className="text-red-500">*</span>}
            </label>
          </div>
          <input
            type="text"
            required={required}
            disabled={disabled}
            value={values.area}
            onChange={(e) => onChange({ area: e.target.value })}
            placeholder="e.g. Sector 4, Mirpur-10, Road 27, বাড্ডা, পৌরসভা, বা ইউনিয়ন/গ্রামের নাম"
            className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black"
          />

          {/* Quick Area / Ward Suggestions for currently selected Thana */}
          {recommendedAreas.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
              <span className="text-[10px] text-gray-400 font-semibold">Suggested areas:</span>
              {recommendedAreas.slice(0, 6).map((sArea) => (
                <button
                  key={sArea}
                  type="button"
                  onClick={() => onChange({ area: sArea })}
                  className="text-[10px] px-2 py-0.5 bg-gray-100 hover:bg-pink-100 hover:text-pink-700 text-gray-600 rounded-md transition-colors cursor-pointer"
                >
                  {sArea}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Postal Code */}
        <div>
          <label className="font-bold text-gray-700 block mb-1">
            5. Postal Code / পোস্ট কোড
          </label>
          <input
            type="text"
            disabled={disabled}
            value={values.postalCode}
            onChange={(e) => onChange({ postalCode: e.target.value })}
            placeholder="e.g. 1216"
            className="w-full bg-gray-50 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-black font-mono font-semibold"
          />
        </div>
      </div>

      {/* 3. Detailed Street Address / House / Flat */}
      <div>
        <label className="font-bold text-gray-700 block mb-1">
          6. House / Road / Landmark (বিস্তারিত ঠিকানা - বাসা/রোড/ফ্ল্যাট নং) {required && <span className="text-red-500">*</span>}
        </label>
        <textarea
          rows={2}
          required={required}
          disabled={disabled}
          value={values.addressLine}
          onChange={(e) => onChange({ addressLine: e.target.value })}
          placeholder="House No., Road No., Flat/Floor No., Village or Nearby Landmark (e.g. House #14, Road #3, Sector #4, Near Baitul Mukarram Mosque)"
          className="w-full bg-gray-50 px-3.5 py-2 rounded-xl border border-gray-200 focus:outline-none focus:border-black text-xs"
        />
        <p className="text-[10px] text-gray-400 mt-1">
          Home delivery courier rider will use this exact street address and landmark to reach your doorstep.
        </p>
      </div>
    </div>
  );
};
