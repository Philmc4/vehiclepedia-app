/** DVLA vehicle enquiry response. */
export type VehicleData = {
  registrationNumber?: string;
  make?: string;
  colour?: string;
  yearOfManufacture?: number;
  fuelType?: string;
  typeApproval?: string;
  wheelplan?: string;
  revenueWeight?: number;
  engineCapacity?: number;
  co2Emissions?: number;
  euroStatus?: string;
  monthOfFirstRegistration?: string;
  monthOfFirstDvlaRegistration?: string;
  dateOfLastV5CIssued?: string;
  markedForExport?: boolean;
  motStatus?: string;
  motExpiryDate?: string;
  taxStatus?: string;
  taxDueDate?: string;
};

export type MotTest = {
  completedDate: string;
  expiryDate?: string;
  testResult: string;
  odometerValue?: string;
  odometerUnit?: string | null;
  motTestNumber?: string;
  defects?: { type: string; text: string; dangerous?: boolean }[];
};

/** DVSA MOT history response. */
export type DvsaData = {
  registration?: string;
  make?: string;
  model?: string;
  fuelType?: string;
  primaryColour?: string;
  manufactureDate?: string;
  hasOutstandingRecall?: string;
  motTestDueDate?: string;
  motTests?: MotTest[];
};

/** The premium provider's response is large and only partly filled in. */
export type VdgData = { Results?: any };

export type Report = {
  id: string;
  registration: string;
  premium: boolean;
  vehicleData: VehicleData | null;
  dvsaData: DvsaData | null;
  vdgData: VdgData | null;
};

type Summary = {
  make: string | null;
  model: string | null;
  year: number | null;
  colour: string | null;
  fuel: string | null;
  typeApproval: string | null;
};

export type HistoryItem = Summary & {
  id: string;
  registration: string;
  premium: boolean;
  searchedAt: string;
};

export type GarageVehicle = Summary & {
  id: string;
  registration: string;
  motStatus: string | null;
  motExpiry: string | null;
  taxStatus: string | null;
  taxExpiry: string | null;
  insuranceExpiry: string | null;
  motAlert: boolean;
  taxAlert: boolean;
  insuranceAlert: boolean;
};

export type Reminders = Pick<GarageVehicle, 'motAlert' | 'taxAlert' | 'insuranceAlert' | 'insuranceExpiry'>;

export type Station = {
  id: string;
  name: string;
  brand: string;
  address: string;
  lat: number;
  lng: number;
  motorway: boolean;
  supermarket: boolean;
  tempClosed: boolean;
  open24: boolean;
  prices: Record<string, { price: number; updated: string | null }>;
};
