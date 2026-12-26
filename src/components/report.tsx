import { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import {
  daysUntil,
  formatDate,
  formatNumber,
  sentenceCase,
  titleCase,
} from "@/lib/format";
import { useTheme } from "@/lib/theme";
import type { MotTest, Report } from "@/lib/types";
import {
  describeImport,
  didPass,
  getChecks,
  getMileage,
  getMot,
  getTaxCost,
  getTitle,
  isRecentImport,
  isSerious,
  luxuryTaxEnds,
  taxStatus,
} from "@/lib/vehicle";

import { Due } from "./due";
import { Facts, Section } from "./facts";
import { MileageChart } from "./mileage-chart";
import { Plate } from "./plate";
import { PremiumDetails } from "./premium-details";
import {
  Badge,
  Button,
  Card,
  Icon,
  Notice,
  pressable,
  toneStyle,
  Txt,
} from "./ui";

const RECALLS_URL =
  "https://www.check-vehicle-recalls.service.gov.uk/recall-type/vehicle/make";
const MOT_TESTS_SHOWN = 3;

function Checks({ report }: { report: Report }) {
  const theme = useTheme();
  return (
    <Card style={styles.list}>
      {getChecks(report).map(({ label, result, tone, locked }, index) => {
        const { icon, color } = toneStyle(tone);
        return (
          <View
            key={label}
            style={[
              styles.row,
              index > 0 && [styles.divided, { borderTopColor: theme.border }],
            ]}
          >
            <Txt color={locked ? "muted" : "text"}>{label}</Txt>
            <View style={styles.result}>
              <Txt variant="strong" color={locked ? "premium" : color}>
                {result}
              </Txt>
              <Icon
                name={locked ? "lock" : icon}
                size={18}
                color={locked ? "premium" : color}
              />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

function Upgrade({
  imported,
  onBuy,
  buying,
}: {
  imported: boolean;
  onBuy: () => void;
  buying: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.upgrade, { backgroundColor: theme.premiumSoft }]}>
      <View style={styles.price}>
        <Txt variant="title" style={styles.flex}>
          Buying this vehicle?
        </Txt>
        <Txt variant="title" color="premium">
          £6
        </Txt>
      </View>
      <Txt>
        {imported
          ? "The premium report covers finance, stolen and write-off records, owners and colour changes. Technical details are limited for imported vehicles."
          : "The premium report covers finance, stolen and write-off records, owners, plate and colour changes, and full technical details."}
      </Txt>
      <Button
        kind="premium"
        label="Get premium report"
        onPress={onBuy}
        loading={buying}
      />
      <Txt variant="small" color="muted">
        You pay on our website, then come back here to see the report.
      </Txt>
    </View>
  );
}

function MotRow({ test, divided }: { test: MotTest; divided: boolean }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const passed = didPass(test);
  const defects = test.defects ?? [];

  return (
    <View style={divided && [styles.divided, { borderTopColor: theme.border }]}>
      <Pressable
        {...pressable(theme)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
      >
        <View style={styles.row}>
          <View style={styles.flex}>
            <Txt variant="strong">{formatDate(test.completedDate)}</Txt>
            <Txt variant="small" color="muted">
              {test.odometerUnit && test.odometerValue
                ? `${formatNumber(test.odometerValue)} ${test.odometerUnit.toUpperCase() === "KM" ? "km" : "miles"}`
                : "No mileage reading"}
              {defects.length > 0 &&
                ` · ${defects.length} comment${defects.length === 1 ? "" : "s"}`}
            </Txt>
          </View>
          <Badge
            label={passed ? "Pass" : "Fail"}
            tone={passed ? "good" : "bad"}
          />
          <View style={open && styles.flipped}>
            <Icon name="expand" size={18} color="muted" />
          </View>
        </View>
      </Pressable>
      {open && (
        <View style={styles.defects}>
          {defects.length === 0 && (
            <Txt variant="small">No comments. All clear.</Txt>
          )}
          {defects.map(({ type, text }, index) => (
            <View key={index} style={styles.defect}>
              <Badge
                label={sentenceCase(type)}
                tone={isSerious(type) ? "bad" : "warn"}
              />
              <Txt variant="small">{sentenceCase(text)}</Txt>
            </View>
          ))}
          {test.motTestNumber && (
            <Txt variant="small" color="muted" selectable>
              Test number {test.motTestNumber}
            </Txt>
          )}
        </View>
      )}
    </View>
  );
}

function MotHistory({ report }: { report: Report }) {
  const [showAll, setShowAll] = useState(false);
  const tests = report.dvsaData?.motTests ?? [];

  if (!tests.length) {
    const due = report.dvsaData?.motTestDueDate;
    return (
      <Card>
        <Txt>
          {due
            ? `No tests yet. The first MOT is due on ${formatDate(due)}.`
            : "No MOT tests are recorded for this vehicle."}
        </Txt>
      </Card>
    );
  }

  const shown = showAll ? tests : tests.slice(0, MOT_TESTS_SHOWN);
  return (
    <>
      <Card style={styles.list}>
        {shown.map((test, index) => (
          <MotRow
            key={test.motTestNumber ?? index}
            test={test}
            divided={index > 0}
          />
        ))}
      </Card>
      {tests.length > shown.length && (
        <Button
          kind="secondary"
          label={`Show all ${tests.length} tests`}
          onPress={() => setShowAll(true)}
        />
      )}
    </>
  );
}

export function ReportBody({
  report,
  onBuy,
  buying,
}: {
  report: Report;
  onBuy: () => void;
  buying: boolean;
}) {
  const { registration, premium, dvsaData, vdgData } = report;
  const vehicle = report.vehicleData ?? {};
  const { make, model } = getTitle(report);
  const mot = getMot(report);
  const tax = taxStatus(vehicle.taxStatus);
  const taxCost = getTaxCost(vehicle);
  const luxuryEnds = luxuryTaxEnds(vehicle);
  const imported = Boolean(vehicle.monthOfFirstDvlaRegistration);
  const mileage = getMileage(dvsaData);
  const taxOverdue = (daysUntil(vehicle.taxDueDate) ?? 0) < 0;

  return (
    <>
      <View style={styles.header}>
        <Plate registration={registration} size={22} />
        <View>
          <Txt variant="display" accessibilityRole="header" style={styles.name}>
            {titleCase(`${make} ${model}`.trim())}
          </Txt>
          <Txt color="muted">
            {[
              vehicle.yearOfManufacture,
              sentenceCase(vehicle.colour ?? dvsaData?.primaryColour),
              sentenceCase(vehicle.fuelType),
            ]
              .filter(Boolean)
              .join(" · ")}
          </Txt>
        </View>
      </View>

      <View style={styles.tiles}>
        <Due label="MOT" status={mot.label} tone={mot.tone} date={mot.date} />
        <Due
          label="Tax"
          status={tax.label}
          tone={tax.tone}
          date={vehicle.taxDueDate}
        />
      </View>

      <Checks report={report} />

      {dvsaData?.hasOutstandingRecall === "Yes" && (
        <View style={styles.section}>
          <Notice tone="bad" title="Outstanding safety recall">
            The manufacturer has recalled this vehicle and the repair isn’t
            recorded as done.
          </Notice>
          <Button
            kind="secondary"
            label="Look up the recall"
            onPress={() => Linking.openURL(RECALLS_URL)}
          />
        </View>
      )}
      {vehicle.markedForExport && (
        <Notice tone="bad" title="Marked as exported">
          {taxOverdue
            ? `The DVLA lists this vehicle as exported. Its tax ended on ${formatDate(vehicle.taxDueDate)}, which is often the export date.`
            : "The DVLA lists this vehicle as exported."}
        </Notice>
      )}
      {imported && (
        <Notice tone="warn" title={premium ? "Imported" : "Possible import"}>
          {describeImport(vehicle)}
        </Notice>
      )}

      {!premium &&
        (isRecentImport(vehicle) ? (
          <Notice tone="neutral" title="Premium report not ready yet">
            The DVLA can take up to 6 weeks to register an imported vehicle. Try
            again in a month.
          </Notice>
        ) : (
          <Upgrade imported={imported} onBuy={onBuy} buying={buying} />
        ))}

      {premium && <PremiumDetails vdgData={vdgData} />}

      <Section title="Vehicle details">
        <Facts
          facts={[
            ["Make", titleCase(vehicle.make)],
            ["Model", titleCase(dvsaData?.model)],
            ["Year", vehicle.yearOfManufacture],
            ["First registered", formatDate(vehicle.monthOfFirstRegistration)],
            ["Fuel", sentenceCase(vehicle.fuelType)],
            [
              "Engine",
              Boolean(vehicle.engineCapacity) &&
                `${(vehicle.engineCapacity! / 1000).toFixed(1)} L`,
            ],
            [
              "CO₂",
              vehicle.co2Emissions !== undefined &&
                `${vehicle.co2Emissions} g/km`,
            ],
            ["Wheelplan", sentenceCase(vehicle.wheelplan)],
            ["Type approval", vehicle.typeApproval],
            [
              "Revenue weight",
              Boolean(vehicle.revenueWeight) &&
                `${formatNumber(vehicle.revenueWeight!)} kg`,
            ],
            ["Last V5C issued", formatDate(vehicle.dateOfLastV5CIssued)],
          ]}
        />
      </Section>

      {(taxCost || imported) && (
        <Section title="Road tax">
          {taxCost ? (
            <Facts
              facts={[
                ["12 months", taxCost.year],
                ["6 months", taxCost.sixMonths],
                ["Band", taxCost.band],
              ]}
            />
          ) : (
            <Card>
              <Txt>
                Tax on imported vehicles is based on engine size or CO₂, so the
                cost varies. Check with the DVLA before you buy.
              </Txt>
            </Card>
          )}
          {luxuryEnds && (
            <Notice tone="warn" title="Listed over £40,000 when new?">
              {`If so, extra tax applies until ${luxuryEnds}. The vehicle’s V5C reference number shows the exact cost on GOV.UK.`}
            </Notice>
          )}
        </Section>
      )}

      {mileage.points.length > 0 && (
        <Section title="Mileage">
          <Card>
            <MileageChart points={mileage.points} />
          </Card>
          {mileage.suspicious && (
            <Notice tone="bad" title="Mileage doesn’t add up">
              The readings go down or mix miles and kilometres. It could be a
              typing error, an engine change or clocking, so ask the seller.
            </Notice>
          )}
        </Section>
      )}

      <Section title="MOT history">
        <MotHistory report={report} />
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { gap: 12 },
  name: { fontSize: 35, lineHeight: 41 },
  tiles: { flexDirection: "row", gap: 10 },
  section: { gap: 12 },
  list: { paddingVertical: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 48,
    paddingVertical: 10,
  },
  divided: { borderTopWidth: StyleSheet.hairlineWidth },
  result: { flexDirection: "row", alignItems: "center", gap: 8 },
  upgrade: {
    borderRadius: 20,
    borderCurve: "continuous",
    padding: 18,
    gap: 12,
  },
  price: { flexDirection: "row", alignItems: "center", gap: 12 },
  flipped: { transform: [{ rotate: "180deg" }] },
  defects: { gap: 12, paddingBottom: 14 },
  defect: { gap: 4, alignItems: "flex-start" },
});
