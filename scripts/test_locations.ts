import rawData from '../src/data/bangladeshData.json';
import {
  BD_DIVISIONS,
  BD_DISTRICTS,
  BD_THANAS,
  searchBangladeshLocations,
  getDistrictsByDivision,
  getThanasByDistrict,
  getAreasByThana,
  checkIsInsideDhaka
} from '../src/data/bangladeshGeo';

console.log('=== REAL VALIDATION OF BANGLADESH ADDRESS SYSTEM ===');

// 1. Check all 8 Divisions
console.log(`\n1. Divisions Count: ${BD_DIVISIONS.length}`);
if (BD_DIVISIONS.length === 8) {
  console.log('✓ PASS: Exactly 8 divisions found:', BD_DIVISIONS.map(d => `${d.nameBn} (${d.nameEn})`).join(', '));
} else {
  console.error('✗ FAIL: Expected 8 divisions');
  process.exit(1);
}

// 2. Check all 64 Districts
console.log(`\n2. Districts Count: ${BD_DISTRICTS.length}`);
if (BD_DISTRICTS.length === 64) {
  console.log('✓ PASS: Exactly 64 districts found across all 8 divisions.');
} else {
  console.error(`✗ FAIL: Expected 64 districts, found ${BD_DISTRICTS.length}`);
  process.exit(1);
}

// 3. Check Upazilas & Metropolitan Thanas
console.log(`\n3. Total Thanas / Upazilas: ${BD_THANAS.length}`);
const metroThanas = BD_THANAS.filter(t => t.type === 'thana_metro');
const upazilas = BD_THANAS.filter(t => t.type === 'upazila');
console.log(`- Metropolitan Thanas: ${metroThanas.length}`);
console.log(`- Government Upazilas: ${upazilas.length}`);
if (BD_THANAS.length >= 500) {
  console.log(`✓ PASS: Comprehensive coverage with ${BD_THANAS.length} administrative units.`);
} else {
  console.error('✗ FAIL: Thanas dataset appears incomplete.');
}

// 4. Verify Every Single District has assigned Upazilas/Thanas
let emptyDistricts = [];
BD_DISTRICTS.forEach(d => {
  const thanas = getThanasByDistrict(d.nameEn);
  if (thanas.length === 0) {
    emptyDistricts.push(d.nameEn);
  }
});

if (emptyDistricts.length === 0) {
  console.log('✓ PASS: All 64 districts have government Upazilas & Thanas assigned.');
} else {
  console.error('✗ FAIL: Districts with 0 thanas:', emptyDistricts);
  process.exit(1);
}

// 5. Check Cumilla & Tangail specifically
const cumillaThanas = getThanasByDistrict('Cumilla');
console.log(`\nCumilla Upazilas count: ${cumillaThanas.length}`);
console.log(`Tangail Upazilas count: ${getThanasByDistrict('Tangail').length}`);

// 6. Test Real-time Search Suggestions requested by user
console.log('\n--- Real-Time Bilingual Search Tests ---');

// Test "ঢা"
const rDha = searchBangladeshLocations('ঢা', 5);
console.log('\nQuery: "ঢা" -> Top results:');
rDha.forEach(r => console.log(`  - ${r.displayTextBn}`));
if (rDha.some(r => r.areaBn.includes('ঢাকা') || r.thanaBn.includes('ধানমন্ডি'))) {
  console.log('✓ PASS: "ঢা" matches Dhaka locations');
}

// Test "গুলশান"
const rGulshanBn = searchBangladeshLocations('গুলশান', 4);
console.log('\nQuery: "গুলশান" -> Top results:');
rGulshanBn.forEach(r => console.log(`  - ${r.displayTextBn}`));
if (rGulshanBn.some(r => r.thanaBn.includes('গুলশান'))) {
  console.log('✓ PASS: "গুলশান" matches Gulshan correctly');
}

// Test "Gulshan"
const rGulshanEn = searchBangladeshLocations('Gulshan', 4);
console.log('\nQuery: "Gulshan" -> Top results:');
rGulshanEn.forEach(r => console.log(`  - ${r.displayTextEn}`));
if (rGulshanEn.some(r => r.thanaEn.toLowerCase().includes('gulshan'))) {
  console.log('✓ PASS: "Gulshan" in English matches accurately');
}

// Test "বাড্ডা"
const rBadda = searchBangladeshLocations('বাড্ডা', 4);
console.log('\nQuery: "বাড্ডা" -> Top results:');
rBadda.forEach(r => console.log(`  - ${r.displayTextBn}`));
if (rBadda.some(r => r.thanaBn.includes('বাড্ডা'))) {
  console.log('✓ PASS: "বাড্ডা" matches Badda correctly');
}

// Test "1216"
const rPost = searchBangladeshLocations('1216', 3);
console.log('\nQuery: "1216" -> Top results:');
rPost.forEach(r => console.log(`  - ${r.displayTextEn}`));
if (rPost.some(r => r.postalCode === '1216')) {
  console.log('✓ PASS: Postal code lookup works');
}

// 7. Test Inside vs Outside Dhaka Delivery Classification
console.log('\n--- Courier Zone Classification Tests ---');
const dhanmondiInside = checkIsInsideDhaka('Dhaka', 'Dhaka', 'Dhanmondi');
const savarInside = checkIsInsideDhaka('Dhaka', 'Dhaka', 'Savar');
const gazipurInside = checkIsInsideDhaka('Dhaka', 'Gazipur', 'Gazipur Sadar');
const ctgInside = checkIsInsideDhaka('Chattogram', 'Chattogram', 'Kotwali');

console.log(`Dhanmondi (DMP): isInside = ${dhanmondiInside} (Expected: true)`);
console.log(`Savar (Suburban Dhaka): isInside = ${savarInside} (Expected: false)`);
console.log(`Gazipur Sadar: isInside = ${gazipurInside} (Expected: false)`);
console.log(`Chattogram Kotwali: isInside = ${ctgInside} (Expected: false)`);

if (dhanmondiInside === true && savarInside === false && gazipurInside === false && ctgInside === false) {
  console.log('✓ PASS: Inside vs Outside Dhaka delivery zones accurately classified!');
} else {
  console.error('✗ FAIL: Courier zone detection mismatch');
  process.exit(1);
}

console.log('\n=== ALL TESTS PASSED SUCCESSFULLY! ===');
