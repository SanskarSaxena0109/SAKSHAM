// Quick test to verify parcel data generation
import { generateRealCGParcels, getViolationSummary, VIOLATION_COLORS } from './data/realCGParcels';

// Run test
const parcels = generateRealCGParcels();
const summary = getViolationSummary();

console.log('=== SAKSHAM PARCEL GENERATION TEST ===');
console.log(`Total Parcels Generated: ${parcels.length}`);
console.log(`Violation Summary:`, summary);
console.log(`Violation Colors:`, VIOLATION_COLORS);
console.log('\n=== First 5 Parcels ===');

parcels.slice(0, 5).forEach((p, idx) => {
  console.log(`${idx + 1}. ID: ${p.id}`);
  console.log(`   Owner: ${p.ownerName}`);
  console.log(`   Coords: [${p.coordinates[0].toFixed(4)}, ${p.coordinates[1].toFixed(4)}]`);
  console.log(`   Violation: ${p.violationType} (Risk: ${p.riskScore}/100)`);
  console.log(`   Location: ${p.address}`);
  console.log('');
});

console.log('=== Last 5 Parcels ===');
parcels.slice(-5).forEach((p, idx) => {
  const actualIdx = parcels.length - 5 + idx;
  console.log(`${actualIdx + 1}. ID: ${p.id}`);
  console.log(`   Owner: ${p.ownerName}`);
  console.log(`   Coords: [${p.coordinates[0].toFixed(4)}, ${p.coordinates[1].toFixed(4)}]`);
  console.log(`   Violation: ${p.violationType} (Risk: ${p.riskScore}/100)`);
  console.log('');
});

console.log('=== ID FORMAT CHECK ===');
const allIDsValid = parcels.every(p => /^CG-CG-\d{2}-\d{2}$/.test(p.id));
console.log(`All IDs match CG-CG-XX-XX format: ${allIDsValid}`);

console.log('=== COORDINATE VALIDATION ===');
const validCoords = parcels.filter(p => 
  Array.isArray(p.coordinates) && 
  p.coordinates.length === 2 &&
  !Number.isNaN(p.coordinates[0]) &&
  !Number.isNaN(p.coordinates[1]) &&
  p.coordinates[0] >= 20 && p.coordinates[0] <= 24.5 &&
  p.coordinates[1] >= 80 && p.coordinates[1] <= 84.5
);
console.log(`Valid Chhattisgarh coordinates: ${validCoords.length}/${parcels.length}`);

console.log('\n✅ TEST COMPLETE');

