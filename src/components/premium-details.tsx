import { formatDate, formatNumber, sentenceCase, titleCase } from '@/lib/format';
import type { VdgData } from '@/lib/types';
import { getWriteOffs, WRITE_OFF_CATEGORIES, type WriteOff } from '@/lib/vehicle';

import { type Fact, Facts, Section } from './facts';
import { Notice } from './ui';

type FinanceRecord = {
  AgreementDate?: string;
  AgreementTerm?: string | number;
  AgreementType?: string;
  FinanceCompany?: string;
  ContactNumber?: string;
  AgreementNumber?: string;
};

type PlateChange = { PreviousVrm?: string; CurrentVrm?: string; DateOfTransaction?: string };

const shown = (value?: string) => (value === 'REDACTED' ? null : value);

/** { FrontLeft: true, Roof: false } -> "Front left" */
const damageAreas = (record: WriteOff) =>
  Object.entries(record.DamageDetails?.DamageLocation ?? {})
    .filter(([, damaged]) => damaged)
    .map(([area]) => sentenceCase(area.replace(/([A-Z])/g, ' $1').trim()))
    .join(', ');

/** What the paid report adds to the free one. */
export function PremiumDetails({ vdgData }: { vdgData: VdgData | null }) {
  const results = vdgData?.Results ?? {};
  const history = results.VehicleDetails?.VehicleHistory ?? {};
  const status = results.VehicleDetails?.VehicleStatus ?? {};
  const police = results.PncDetails;
  const finance: FinanceRecord[] = results.FinanceDetails?.FinanceRecordList ?? [];
  const writeOffs = getWriteOffs(vdgData) ?? [];
  const plates: PlateChange[] = history.PlateChangeList ?? [];
  const colours = history.ColourDetails ?? {};

  const model = results.ModelDetails ?? {};
  const body = model.BodyDetails ?? {};
  const size = model.Dimensions ?? {};
  const performance = model.Performance ?? {};
  const powertrain = model.Powertrain ?? {};
  const battery = powertrain.EvDetails?.TechnicalDetails?.BatteryDetailsList?.[0];

  const amount = (value: number | undefined, unit: string) =>
    Boolean(value) && `${formatNumber(value!)} ${unit}`;
  const mpg = (value?: number) => Boolean(value) && `${value} mpg`;

  const technical: Fact[] = [
    ['Variant', model.ModelIdentification?.ModelVariant],
    ['Body', body.BodyStyle],
    ['Doors', body.NumberOfDoors],
    ['Seats', body.NumberOfSeats],
    ['Transmission', sentenceCase(powertrain.Transmission?.TransmissionType)],
    ['Gears', powertrain.Transmission?.NumberOfGears],
    ['Power', amount(performance.Power?.Bhp, 'bhp')],
    ['Torque', amount(performance.Torque?.LbFt, 'lb ft')],
    ['Top speed', amount(performance.Statistics?.MaxSpeedMph, 'mph')],
    [
      '0 to 60 mph',
      Boolean(performance.Statistics?.ZeroToSixtyMph) && `${performance.Statistics.ZeroToSixtyMph} s`,
    ],
    ['Combined economy', mpg(performance.FuelEconomy?.CombinedMpg)],
    ['Town economy', mpg(performance.FuelEconomy?.UrbanColdMpg)],
    ['Motorway economy', mpg(performance.FuelEconomy?.ExtraUrbanMpg)],
    ['Battery', Boolean(battery?.TotalCapacityKwh) && `${battery.TotalCapacityKwh} kWh`],
    ['Fuel tank', amount(body.FuelTankCapacityLitres, 'litres')],
    ['Length', amount(size.LengthMm, 'mm')],
    ['Width', amount(size.WidthMm, 'mm')],
    ['Height', amount(size.HeightMm, 'mm')],
    ['Kerb weight', amount(model.Weights?.KerbWeightKg, 'kg')],
  ];
  const hasTechnical = technical.some(([, value]) => value);

  return (
    <>
      {finance.length > 0 && (
        <Section title="Outstanding finance">
          {finance.map((record, index) => (
            <Facts
              key={index}
              facts={[
                ['Company', titleCase(record.FinanceCompany)],
                ['Type', sentenceCase(record.AgreementType)],
                ['Agreement date', formatDate(record.AgreementDate)],
                ['Length', Boolean(record.AgreementTerm) && `${record.AgreementTerm} months`],
                ['Phone', shown(record.ContactNumber)],
                ['Agreement number', shown(record.AgreementNumber)],
              ]}
            />
          ))}
          {finance.some(({ AgreementType }) => AgreementType === 'UNIT STOCKING') && (
            <Notice tone="warn" title="Unit stocking">
              Dealers use this to fund the vehicles on their forecourt, so it is common. Ask the dealer about
              it.
            </Notice>
          )}
        </Section>
      )}

      {police?.IsStolen && (
        <Section title="Reported stolen">
          <Facts
            facts={[
              ['Status', sentenceCase(police.CurrentStatusOnRecord)],
              ['Reported', formatDate(police.DateReportedStolen)],
              ['Added to police records', formatDate(police.DateRecordAddedToPnc)],
              ['Police force', titleCase(police.PoliceForceName)],
            ]}
          />
        </Section>
      )}

      {writeOffs.length > 0 && (
        <Section title="Insurance write-off">
          {writeOffs.map((record, index) => (
            <Facts
              key={index}
              facts={[
                ['Category', record.Category],
                ['Status', sentenceCase(record.Status)],
                ['Date', formatDate(record.LossDate)],
                ['Insurer', titleCase(record.InsurerName)],
                ['Insurer phone', shown(record.ContactNumber)],
                ['Claim number', shown(record.ClaimNumber)],
                ['Cause', sentenceCase(record.DamageDetails?.CauseOfDamage)],
                ['Damage', damageAreas(record)],
              ]}
            />
          ))}
          {[...new Set(writeOffs.map(({ Category }) => Category))].map(
            (category) =>
              category &&
              WRITE_OFF_CATEGORIES[category] && (
                <Notice key={category} tone="bad" title={`What category ${category} means`}>
                  {WRITE_OFF_CATEGORIES[category]}
                </Notice>
              ),
          )}
        </Section>
      )}

      {status.IsScrapped && (
        <Notice tone="bad" title="Scrapped">
          {`The DVLA marked this vehicle as scrapped${status.DateScrapped ? ` on ${formatDate(status.DateScrapped)}` : ''}.`}
        </Notice>
      )}

      {results.VehicleDetails && (
        <Section title="Ownership and identity">
          <Facts
            facts={[
              [
                'Owners',
                history.KeeperChangeList && (history.KeeperChangeList[0]?.NumberOfPreviousKeepers ?? 0) + 1,
              ],
              ['Plate changes', plates.length],
              ...plates.map(({ PreviousVrm, CurrentVrm, DateOfTransaction }): Fact => [
                `${PreviousVrm} to ${CurrentVrm}`,
                formatDate(DateOfTransaction),
              ]),
              ['Colour changes', colours.NumberOfColourChanges ?? 0],
              ...(colours.NumberOfColourChanges > 0
                ? ([
                    ['Original colour', sentenceCase(colours.OriginalColour)],
                    ['Current colour', sentenceCase(colours.CurrentColour)],
                    ['Last colour change', formatDate(colours.LatestColourChangeDate)],
                  ] as Fact[])
                : []),
              ['VIN ends in', results.VehicleDetails.VehicleIdentification?.VinLast5],
            ]}
          />
        </Section>
      )}

      {hasTechnical && (
        <Section title="Technical details">
          <Facts facts={technical} />
        </Section>
      )}
    </>
  );
}
