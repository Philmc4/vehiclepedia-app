import type { Report } from './types';

// Reports opened since the app started, so a finished search shows straight away.
const reports = new Map<string, Report>();

export const getReport = (registration: string) => reports.get(registration) ?? null;
export const keepReport = (report: Report) => {
  reports.set(report.registration, report);
  return report;
};
export const clearReports = () => reports.clear();
