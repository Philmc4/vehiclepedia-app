// How the website reads the DVLA, DVSA and premium data, kept in step with
// lib/utils.js and lib/vehicleVariants.js in Vehiclepedia web.

import { formatDate } from './format';
import type { DvsaData, MotTest, Report, VehicleData } from './types';

export type Tone = 'good' | 'bad' | 'warn' | 'neutral';

const TAX_BANDS: [letter: string, max: number, year: string, sixMonths: string | null][] = [
  ['A', 100, '£20', null],
  ['B', 110, '£20', null],
  ['C', 120, '£35', null],
  ['D', 130, '£170', '£93.50'],
  ['E', 140, '£200', '£110'],
  ['F', 150, '£225', '£123.75'],
  ['G', 165, '£275', '£151.25'],
  ['H', 175, '£325', '£178.75'],
  ['I', 185, '£360', '£198'],
  ['J', 200, '£410', '£225.50'],
  ['K', 225, '£445', '£244.75'],
  ['L', 255, '£760', '£418'],
  ['M', Infinity, '£790', '£434.50'],
];

const MOTORBIKE_BANDS: typeof TAX_BANDS = [
  ['A', 150, '£27', null],
  ['B', 400, '£59', '£31.35'],
  ['C', 600, '£90', '£47.85'],
  ['D', Infinity, '£125', '£66.55'],
];

export type TaxCost = { year: string; sixMonths: string | null; band?: string };

export const isMotorbike = (typeApproval?: string | null) => Boolean(typeApproval?.startsWith('L'));
export const isHeavy = (vehicle: VehicleData | null) =>
  Boolean(vehicle?.typeApproval?.startsWith('N') && /diesel|heavy oil/i.test(vehicle.fuelType ?? ''));

/** What road tax costs, or null where the website doesn't estimate it either. */
export function getTaxCost(vehicle: VehicleData): TaxCost | null {
  if (vehicle.monthOfFirstDvlaRegistration || isHeavy(vehicle)) return null;

  const inBand = (bands: typeof TAX_BANDS, value?: number): TaxCost | null => {
    const band = value === undefined ? null : bands.find(([, max]) => value <= max);
    return band ? { band: band[0], year: band[2], sixMonths: band[3] } : null;
  };

  if (isMotorbike(vehicle.typeApproval)) return inBand(MOTORBIKE_BANDS, vehicle.engineCapacity);

  const registered = vehicle.monthOfFirstRegistration;
  if (registered && registered < '2001-03') {
    if (!vehicle.engineCapacity) return null;
    return vehicle.engineCapacity <= 1549
      ? { year: '£230', sixMonths: '£126.50' }
      : { year: '£375', sixMonths: '£206.25' };
  }
  if (registered && registered >= '2017-04') return { year: '£200', sixMonths: '£110' };
  return inBand(TAX_BANDS, vehicle.co2Emissions);
}

/** Cars listed over £40,000 pay extra until six years after they were made. */
export const luxuryTaxEnds = (vehicle: VehicleData) =>
  vehicle.yearOfManufacture &&
    !isMotorbike(vehicle.typeApproval) &&
    !isHeavy(vehicle) &&
    !vehicle.monthOfFirstDvlaRegistration &&
    vehicle.yearOfManufacture > new Date().getFullYear() - 6
    ? vehicle.yearOfManufacture + 6
    : null;

export function motStatus(status?: string | null): { label: string; tone: Tone } {
  if (status === 'Valid') return { label: 'Valid', tone: 'good' };
  if (status === 'No details held by DVLA') return { label: 'Not needed yet', tone: 'neutral' };
  if (!status || status === 'Unknown' || status === 'No results returned')
    return { label: 'Unknown', tone: 'neutral' };
  return { label: 'Expired', tone: 'bad' };
}

export function taxStatus(status?: string | null): { label: string; tone: Tone } {
  if (status === 'Taxed') return { label: 'Taxed', tone: 'good' };
  if (status === 'SORN') return { label: 'SORN', tone: 'warn' };
  if (!status || status === 'Unknown') return { label: 'Unknown', tone: 'neutral' };
  return { label: 'Not taxed', tone: 'bad' };
}

/** Heavy vehicles go by their last test, as the DVLA doesn't hold a status. */
export function getMot({ vehicleData, dvsaData }: Report) {
  const lastTest = dvsaData?.motTests?.[0];
  if (isHeavy(vehicleData) && lastTest) {
    const passed = lastTest.testResult === 'PASSED';
    return {
      label: passed ? 'Valid' : 'Failed',
      tone: (passed ? 'good' : 'bad') as Tone,
      date: vehicleData?.motExpiryDate ?? lastTest.expiryDate,
    };
  }
  return {
    ...motStatus(vehicleData?.motStatus),
    date: vehicleData?.motExpiryDate ?? (lastTest ? lastTest.expiryDate : dvsaData?.motTestDueDate),
  };
}

export type Check = { label: string; result: string; tone: Tone; locked?: boolean };

/** The website's key information: what is clear, what isn't, and what needs premium. */
export function getChecks({ premium, vehicleData, dvsaData, vdgData }: Report): Check[] {
  const flag = (label: string, issue: unknown): Check => ({
    label,
    result: issue ? 'Issue found' : 'Clear',
    tone: issue ? 'bad' : 'good',
  });
  const recall = flag('Safety recall', dvsaData?.hasOutstandingRecall === 'Yes');
  const imported = Boolean(vehicleData?.monthOfFirstDvlaRegistration);

  if (!premium) {
    const locked = (label: string): Check => ({ label, result: 'Premium', tone: 'neutral', locked: true });
    return [
      recall,
      flag('Exported', vehicleData?.markedForExport),
      imported ? { label: 'Imported', result: 'Possible import', tone: 'warn' } : locked('Imported'),
      locked('Outstanding finance'),
      locked('Stolen'),
      locked('Written off'),
      locked('Scrapped'),
      locked('Colour changes'),
    ];
  }

  const results = vdgData?.Results ?? {};
  const status = results.VehicleDetails?.VehicleStatus ?? {};
  /** Never "Clear" for something the provider didn't answer. */
  const known = (label: string, source: unknown, issue: unknown): Check =>
    source ? flag(label, issue) : { label, result: 'No data', tone: 'neutral' };

  return [
    known('Outstanding finance', results.FinanceDetails, results.FinanceDetails?.FinanceRecordList?.length),
    known('Stolen', results.PncDetails, results.PncDetails?.IsStolen),
    known('Written off', getWriteOffs(vdgData) !== null, getWriteOffs(vdgData)?.length),
    known('Scrapped', results.VehicleDetails, status.IsScrapped),
    flag('Exported', vehicleData?.markedForExport || status.IsExported),
    imported
      ? { label: 'Imported', result: 'Issue found', tone: 'bad' }
      : known(
        'Imported',
        results.VehicleDetails,
        status.IsImported || status.IsImportedFromNi || status.IsImportedFromOutsideEu,
      ),
    recall,
    known(
      'Colour changes',
      results.VehicleDetails,
      results.VehicleDetails?.VehicleHistory?.ColourDetails?.NumberOfColourChanges,
    ),
  ];
}

export type WriteOff = {
  Status?: string;
  Category?: string;
  LossDate?: string;
  InsurerName?: string;
  ContactNumber?: string;
  ClaimNumber?: string;
  DamageDetails?: { CauseOfDamage?: string; DamageLocation?: Record<string, unknown> };
};

/** Write-off records, or null when the provider returned nothing to go on. */
export function getWriteOffs(vdgData: Report['vdgData']): WriteOff[] | null {
  const details = vdgData?.Results?.MiaftrDetailsEnhanced || vdgData?.Results?.MiaftrDetails;
  return details ? (details.WriteOffRecordList ?? []) : null;
}

export const WRITE_OFF_CATEGORIES: Record<string, string> = {
  A: 'So badly damaged it should be scrapped, parts included, and never return to the road.',
  B: "Extensive damage. Some parts can be reused, but the car can't return to the road.",
  S: 'Structural damage, such as a bent chassis. It needs professional repair before it is safe to drive.',
  N: 'No structural damage, but not worth the insurer repairing. Brakes, steering or other safety parts may still be affected.',
  C: 'Replaced by Category S. Structural damage that needs professional repair.',
  D: 'Replaced by Category N. No structural damage, but not worth the insurer repairing.',
};

export const didPass = (test: MotTest) => test.testResult === 'PASSED';
export const isSerious = (type: string) => type === 'MAJOR' || type === 'DANGEROUS' || type === 'FAIL';

export type MileagePoint = { year: number; mileage: number; unit: string };

/** The first reading of each year, oldest first, and whether they make sense. */
export function getMileage(dvsaData: DvsaData | null) {
  const readings = (dvsaData?.motTests ?? [])
    .filter((test) => test.odometerUnit && Number(test.odometerValue) > 0)
    .map((test) => ({
      date: test.completedDate,
      year: Number(test.completedDate.slice(0, 4)),
      mileage: Number(test.odometerValue),
      unit: String(test.odometerUnit).toUpperCase(),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const points: MileagePoint[] = readings.filter(
    (reading, index) => index === 0 || reading.year !== readings[index - 1].year,
  );
  const wentDown = points.some((point, i) => i > 0 && point.mileage < points[i - 1].mileage);
  const mixedUnits = readings.some((reading) => reading.unit !== 'MI');
  return { points, suspicious: wentDown || mixedUnits };
}

export function getTitle({ registration, vehicleData, dvsaData }: Report) {
  return {
    make: vehicleData?.make || dvsaData?.make || registration,
    model: dvsaData?.model || '',
  };
}

/** Registered abroad first, and only this month in the UK: no premium data exists yet. */
export const isRecentImport = (vehicle: VehicleData | null) => {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return vehicle?.monthOfFirstDvlaRegistration === month;
};

export const describeImport = (vehicle: VehicleData) =>
  `First registered ${formatDate(vehicle.monthOfFirstRegistration)}, then with the DVLA ${formatDate(vehicle.monthOfFirstDvlaRegistration)}. Two dates usually mean the vehicle came from abroad, so ask the seller about it.`;
