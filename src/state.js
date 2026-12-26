import { reportData } from './data.js';

const latestMonth = reportData.period.months.at(-1);

export const state = {
  selectedMonth: latestMonth.id,
  selectedFunnel: 'warm',
  managersOnShift: reportData.staffing.defaultManagersOnShift,
  theme: 'light',
  recommendationOpen: false
};
