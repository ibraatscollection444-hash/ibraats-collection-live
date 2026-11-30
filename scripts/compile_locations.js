import fs from 'fs';
import path from 'path';
import { divisions, districts } from './data_base.js';
import { thanasGroup1 } from './data_thanas_1.js';
import { thanasGroup2 } from './data_thanas_2.js';
import { thanasGroup3 } from './data_thanas_3.js';
import { thanasGroup4 } from './data_thanas_4.js';

const allThanas = [
  ...thanasGroup1,
  ...thanasGroup2,
  ...thanasGroup3,
  ...thanasGroup4
];

console.log(`Summary Statistics:`);
console.log(`- Divisions: ${divisions.length}`);
console.log(`- Districts: ${districts.length}`);
console.log(`- Thanas / Upazilas: ${allThanas.length}`);

// Verify every district has at least 1 upazila / thana
const missingDistricts = districts.filter(d => !allThanas.some(t => t.districtId === d.id));
if (missingDistricts.length > 0) {
  console.error('Error! Missing thanas for districts:', missingDistricts.map(d => d.nameEn));
  process.exit(1);
} else {
  console.log('✓ Verified: All 64 districts have government Upazilas & Thanas assigned!');
}

const payload = {
  version: '2.0.0',
  country: 'Bangladesh',
  countryBn: 'বাংলাদেশ',
  totalDivisions: divisions.length,
  totalDistricts: districts.length,
  totalThanasUpazilas: allThanas.length,
  divisions,
  districts,
  thanas: allThanas
};

const outputPath = path.resolve('src/data/bangladeshData.json');
fs.writeFileSync(outputPath, JSON.stringify(payload, null, 2), 'utf-8');
console.log(`Successfully wrote database to ${outputPath} (${(fs.statSync(outputPath).size / 1024).toFixed(1)} KB)`);
