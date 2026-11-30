/**
 * Comprehensive Bangladesh Location & Administrative Directory
 * Covers all 8 Divisions, 64 Districts, and 600+ Upazilas & Metropolitan Thanas.
 * Official data grounded in Bangladesh National Portal & Bangladesh Post Office.
 * Supports real-time bilingual search (Bengali & English) and cascading administrative relationships.
 */

import rawData from './bangladeshData.json';

export interface Division {
  id: string;
  nameEn: string;
  nameBn: string;
}

export interface District {
  id: string;
  divisionId: string;
  nameEn: string;
  nameBn: string;
}

export interface ThanaUpazila {
  id: string;
  districtId: string;
  divisionId: string;
  nameEn: string;
  nameBn: string;
  postalCode: string;
  type: 'upazila' | 'thana_metro';
  isDhakaCity?: boolean;
  unionWardAreas?: string[];
  commonAreas?: string[]; // Backwards compatibility
}

export interface LocationSuggestion {
  id: string;
  divisionEn: string;
  divisionBn: string;
  districtEn: string;
  districtBn: string;
  thanaEn: string;
  thanaBn: string;
  type: 'upazila' | 'thana_metro';
  areaEn: string;
  areaBn: string;
  postalCode: string;
  isInsideDhaka: boolean;
  displayTextEn: string;
  displayTextBn: string;
}

// 8 Official Divisions
export const BD_DIVISIONS: Division[] = rawData.divisions;

// 64 Official Districts
export const BD_DISTRICTS: District[] = rawData.districts;

// Complete Upazilas & Metropolitan Thanas
export const BD_THANAS: ThanaUpazila[] = (rawData.thanas as any[]).map((t) => ({
  ...t,
  commonAreas: t.unionWardAreas || t.commonAreas || [],
}));

/**
 * Pre-flatten searchable entries for ultra-fast, local zero-latency indexing.
 */
const ALL_SUGGESTIONS: LocationSuggestion[] = [];

// Index all thanas, upazilas, and their prominent unions/wards/sub-areas
BD_THANAS.forEach((thana) => {
  const dist = BD_DISTRICTS.find((d) => d.id === thana.districtId);
  const div = BD_DIVISIONS.find((v) => v.id === thana.divisionId);

  const divisionEn = div?.nameEn || 'Dhaka';
  const divisionBn = div?.nameBn || 'ঢাকা';
  const districtEn = dist?.nameEn || 'Dhaka';
  const districtBn = dist?.nameBn || 'ঢাকা';

  const isInsideDhaka =
    thana.divisionId === 'dhaka' &&
    thana.districtId === 'dhaka' &&
    thana.isDhakaCity !== false;

  const typeLabelBn = thana.type === 'thana_metro' ? 'মহানগর থানা' : 'উপজেলা';

  // Primary Thana / Upazila Suggestion
  ALL_SUGGESTIONS.push({
    id: thana.id,
    divisionEn,
    divisionBn,
    districtEn,
    districtBn,
    thanaEn: thana.nameEn,
    thanaBn: thana.nameBn,
    type: thana.type,
    areaEn: thana.nameEn,
    areaBn: thana.nameBn,
    postalCode: thana.postalCode,
    isInsideDhaka,
    displayTextEn: `${thana.nameEn} (${thana.type === 'thana_metro' ? 'Thana' : 'Upazila'}), ${districtEn}, ${divisionEn} • Post: ${thana.postalCode}`,
    displayTextBn: `${thana.nameBn} (${typeLabelBn}), ${districtBn}, ${divisionBn} • পোস্ট: ${thana.postalCode}`,
  });

  // Index sub-areas, unions, wards, and municipalities
  const subAreas = thana.unionWardAreas || thana.commonAreas || [];
  subAreas.forEach((sub, idx) => {
    ALL_SUGGESTIONS.push({
      id: `${thana.id}-sub-${idx}`,
      divisionEn,
      divisionBn,
      districtEn,
      districtBn,
      thanaEn: thana.nameEn,
      thanaBn: thana.nameBn,
      type: thana.type,
      areaEn: `${sub}, ${thana.nameEn}`,
      areaBn: `${sub}, ${thana.nameBn}`,
      postalCode: thana.postalCode,
      isInsideDhaka,
      displayTextEn: `${sub}, ${thana.nameEn}, ${districtEn} • Post: ${thana.postalCode}`,
      displayTextBn: `${sub}, ${thana.nameBn}, ${districtBn} • পোস্ট: ${thana.postalCode}`,
    });
  });
});

/**
 * Normalizes text for bilingual fuzzy & prefix matching
 */
function normalizeQuery(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .trim()
    .replace(/[,\-\/\.]/g, ' ')
    .replace(/\s+/g, ' ');
}

/**
 * Real-time fast bilingual search matching both English and Bengali prefixes and tokens.
 * Matches:
 *  - "ঢা" -> Dhaka, Dhanmondi, etc.
 *  - "গুলশান" or "Gulshan"
 *  - "বাড্ডা" or "Badda"
 *  - "মিরপুর" or "Mirpur"
 *  - Postal codes like "1216", "4000", "6000", etc.
 */
export function searchBangladeshLocations(query: string, limit = 10): LocationSuggestion[] {
  if (!query || query.trim().length === 0) {
    return [];
  }

  const rawQ = query.trim();
  const q = normalizeQuery(rawQ);
  const terms = q.split(' ').filter(Boolean);

  const matched = ALL_SUGGESTIONS.filter((item) => {
    const haystack = normalizeQuery(
      `${item.areaEn} ${item.areaBn} ${item.thanaEn} ${item.thanaBn} ${item.districtEn} ${item.districtBn} ${item.divisionEn} ${item.divisionBn} ${item.postalCode}`
    );

    // Every search term must be contained in the item
    return terms.every((t) => haystack.includes(t));
  });

  // Intelligent ranking:
  // 1. Exact match on area/thana
  // 2. Prefix match on Bengali or English area/thana
  // 3. Dhaka City and major urban centres prioritized for common ambiguous queries
  return matched
    .sort((a, b) => {
      const aAreaEn = a.areaEn.toLowerCase();
      const aAreaBn = a.areaBn;
      const bAreaEn = b.areaEn.toLowerCase();
      const bAreaBn = b.areaBn;

      const aThanaEn = a.thanaEn.toLowerCase();
      const aThanaBn = a.thanaBn;
      const bThanaEn = b.thanaEn.toLowerCase();
      const bThanaBn = b.thanaBn;

      // Exact area match
      const aExact = aAreaEn === q || aAreaBn === rawQ || aThanaEn === q || aThanaBn === rawQ;
      const bExact = bAreaEn === q || bAreaBn === rawQ || bThanaEn === q || bThanaBn === rawQ;
      if (aExact && !bExact) return -1;
      if (!aExact && bExact) return 1;

      // Prefix match on area or thana
      const aStarts =
        aAreaEn.startsWith(q) ||
        aAreaBn.startsWith(rawQ) ||
        aThanaEn.startsWith(q) ||
        aThanaBn.startsWith(rawQ) ||
        a.postalCode.startsWith(q);
      const bStarts =
        bAreaEn.startsWith(q) ||
        bAreaBn.startsWith(rawQ) ||
        bThanaEn.startsWith(q) ||
        bThanaBn.startsWith(rawQ) ||
        b.postalCode.startsWith(q);

      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;

      // Sub-area vs main thana: main thanas prioritized
      if (!a.id.includes('-sub-') && b.id.includes('-sub-')) return -1;
      if (a.id.includes('-sub-') && !b.id.includes('-sub-')) return 1;

      return 0;
    })
    .slice(0, limit);
}

/**
 * Get districts for a given division ID or name (English or Bengali)
 */
export function getDistrictsByDivision(divisionKey: string): District[] {
  if (!divisionKey) return [];
  const divLower = divisionKey.toLowerCase().trim();
  const foundDiv = BD_DIVISIONS.find(
    (d) =>
      d.id === divLower ||
      d.nameEn.toLowerCase() === divLower ||
      d.nameBn === divisionKey.trim()
  );
  if (!foundDiv) return BD_DISTRICTS;
  return BD_DISTRICTS.filter((d) => d.divisionId === foundDiv.id);
}

/**
 * Get thanas and upazilas for a given district ID or name (English or Bengali)
 */
export function getThanasByDistrict(districtKey: string): ThanaUpazila[] {
  if (!districtKey) return [];
  const distLower = districtKey.toLowerCase().trim();
  const foundDist = BD_DISTRICTS.find(
    (d) =>
      d.id === distLower ||
      d.nameEn.toLowerCase() === distLower ||
      d.nameBn === districtKey.trim()
  );
  if (!foundDist) return BD_THANAS;
  return BD_THANAS.filter((t) => t.districtId === foundDist.id);
}

/**
 * Get union / ward / area recommendations for a given thana/upazila
 */
export function getAreasByThana(thanaKey: string): string[] {
  if (!thanaKey) return [];
  const thanaLower = thanaKey.toLowerCase().trim();
  const foundThana = BD_THANAS.find(
    (t) =>
      t.id === thanaLower ||
      t.nameEn.toLowerCase() === thanaLower ||
      t.nameBn === thanaKey.trim()
  );
  if (!foundThana) return [];
  return foundThana.unionWardAreas || foundThana.commonAreas || [];
}

/**
 * Detect whether a location is inside Dhaka City delivery zone
 */
export function checkIsInsideDhaka(division: string, district: string, thana?: string): boolean {
  const divLower = (division || '').toLowerCase().trim();
  const distLower = (district || '').toLowerCase().trim();
  const thanaLower = (thana || '').toLowerCase().trim();

  // If division is not Dhaka, definitely outside
  if (!divLower.includes('dhaka') && !divLower.includes('ঢাকা')) {
    return false;
  }

  // If district is outside Dhaka (e.g. Gazipur, Narayanganj, Tangail) -> outside Dhaka
  if (
    distLower.includes('gazipur') || distLower.includes('গাজীপুর') ||
    distLower.includes('narayanganj') || distLower.includes('নারায়ণগঞ্জ') ||
    distLower.includes('tangail') || distLower.includes('টাঙ্গাইল') ||
    distLower.includes('faridpur') || distLower.includes('ফরিদপুর') ||
    distLower.includes('manikganj') || distLower.includes('মানিকগঞ্জ') ||
    distLower.includes('munshiganj') || distLower.includes('মুন্সীগঞ্জ') ||
    distLower.includes('narsingdi') || distLower.includes('নরসিংদী') ||
    distLower.includes('kishoreganj') || distLower.includes('কিশোরগঞ্জ') ||
    distLower.includes('gopalganj') || distLower.includes('গোপালগঞ্জ') ||
    distLower.includes('madaripur') || distLower.includes('মাদারীপুর') ||
    distLower.includes('rajbari') || distLower.includes('রাজবাড়ী') ||
    distLower.includes('shariatpur') || distLower.includes('শরীয়তপুর')
  ) {
    return false;
  }

  // Non-city thanas/upazilas of Dhaka district like Savar, Dhamrai, Dohar, Nawabganj, Ashulia are outside Dhaka city courier
  if (
    thanaLower.includes('dhamrai') || thanaLower.includes('ধামরাই') ||
    thanaLower.includes('dohar') || thanaLower.includes('দোহার') ||
    thanaLower.includes('nawabganj') || thanaLower.includes('নবাবগঞ্জ') ||
    thanaLower.includes('savar') || thanaLower.includes('সাভার') ||
    thanaLower.includes('ashulia') || thanaLower.includes('আশুলিয়া')
  ) {
    return false;
  }

  // Inside Dhaka city (DMP metropolitan zone)
  return true;
}
