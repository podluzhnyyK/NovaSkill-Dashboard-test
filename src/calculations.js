import { reportData } from './data.js';

export function calculateStaffingScenario(managersOnShift, data = reportData) {
  const managers = Number(managersOnShift);
  if (!Number.isInteger(managers) || managers < 1) {
    throw new RangeError('Количество менеджеров должно быть положительным целым числом.');
  }

  const { staffing } = data;
  const demandHours = staffing.dailyUsefulWorkHours;
  const teamCapacityHours = managers * staffing.usefulHoursPerManagerPerShift;
  const workloadHoursPerManager = demandHours / managers;
  const utilizationPercent = demandHours === 0 ? 0 : (demandHours / teamCapacityHours) * 100;
  const capacityBalanceHours = teamCapacityHours - demandHours;
  const reserveThresholdHours = demandHours * (staffing.balanceThresholdPercent / 100);
  const capacityBalancePercent = demandHours === 0 ? null : (capacityBalanceHours / demandHours) * 100;

  let status;
  if (demandHours === 0) status = 'no-demand';
  else if (capacityBalanceHours < 0) status = 'deficit';
  else if (capacityBalanceHours <= reserveThresholdHours) status = 'balance';
  else status = 'reserve';

  return {
    managersOnShift: managers,
    demandHours,
    teamCapacityHours,
    workloadHoursPerManager,
    utilizationPercent,
    capacityBalanceHours,
    capacityBalancePercent,
    balanceThresholdPercent: staffing.balanceThresholdPercent,
    status
  };
}

export function calculateHeadcount(data = reportData) {
  const { staffing } = data;
  const weeklyUsefulWorkHours = staffing.dailyUsefulWorkHours * staffing.operatingDaysPerWeek;
  const baseHeadcountExact = weeklyUsefulWorkHours /
    (staffing.usefulHoursPerManagerPerShift * staffing.shiftsPerEmployeePerWeek52);
  const baseHeadcount = Math.ceil(baseHeadcountExact);
  const headcountWithReserve = Math.ceil(baseHeadcountExact * (1 + staffing.reservePercent / 100));
  const headcount61 = Math.ceil(weeklyUsefulWorkHours /
    (staffing.usefulHoursPerManagerPerShift * staffing.shiftsPerEmployeePerWeek61));

  return {
    weeklyUsefulWorkHours,
    baseHeadcountExact,
    baseHeadcount,
    headcountWithReserve,
    headcount61,
    reservePercent: staffing.reservePercent
  };
}

export function calculateOutsourcingBenchmark(data = reportData) {
  const { staffing, outsourcing } = data;
  const contractorManagersOnShift = outsourcing.averageManagersOnShift;
  const requiredManagersOnShift = staffing.dailyUsefulWorkHours / staffing.usefulHoursPerManagerPerShift;
  const managerDifference = contractorManagersOnShift - requiredManagersOnShift;
  const differencePercent = requiredManagersOnShift === 0 ? null : (managerDifference / requiredManagersOnShift) * 100;
  const recordedActivityHoursPerManager = outsourcing.recordedActivityHoursPerManagerPerDay;
  const estimatedRecordedActivityTeamHours = contractorManagersOnShift * recordedActivityHoursPerManager;

  return {
    contractorHeadcount: outsourcing.contractorHeadcount,
    contractorManagersOnShift,
    requiredManagersOnShift,
    managerDifference,
    differencePercent,
    recordedActivityHoursPerManager,
    estimatedRecordedActivityTeamHours,
    callAttemptsPerManagerPerDay: outsourcing.callAttemptsPerManagerPerDay,
    messagesPerManagerPerDay: outsourcing.messagesPerManagerPerDay,
    phoneMinutesPerManagerPerDay: outsourcing.phoneMinutesPerManagerPerDay
  };
}

export function calculateMonthChange(current, previous) {
  if (!previous) return null;
  return {
    warm: previous.warmContactsPerDay === 0 ? null :
      ((current.warmContactsPerDay - previous.warmContactsPerDay) / previous.warmContactsPerDay) * 100,
    hot: previous.hotLeadsPerDay === 0 ? null :
      ((current.hotLeadsPerDay - previous.hotLeadsPerDay) / previous.hotLeadsPerDay) * 100
  };
}

export function calculateLatestWarmPerHotRatio(data = reportData) {
  const latest = data.period.months.at(-1);
  if (!latest || latest.hotLeadsPerDay === 0) return null;
  return latest.warmContactsPerDay / latest.hotLeadsPerDay;
}

export function formatNumber(value, maximumFractionDigits = 0, minimumFractionDigits = 0) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return new Intl.NumberFormat('ru-RU', { minimumFractionDigits, maximumFractionDigits }).format(value);
}

export function formatSignedHours(value) {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  const abs = Math.abs(value);
  const formatted = Number.isInteger(abs) ? String(abs) : abs.toFixed(1).replace('.', ',');
  return `${sign}${formatted} ч`;
}

export function formatDuration(totalMinutes) {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours && remainder) return `${hours} ч ${remainder} мин`;
  if (hours) return `${hours} ч`;
  return `${remainder} мин`;
}

export function formatMonthRange(months) {
  if (!months.length) return '';
  const first = months[0];
  const last = months.at(-1);
  if (first.id === last.id && first.year === last.year) return `${first.label} ${first.year}`;
  if (first.year === last.year) return `${first.label} — ${last.label} ${last.year}`;
  return `${first.label} ${first.year} — ${last.label} ${last.year}`;
}
