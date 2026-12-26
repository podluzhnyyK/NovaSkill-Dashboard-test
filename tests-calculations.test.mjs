import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHeadcount,
  calculateLatestWarmPerHotRatio,
  calculateMonthChange,
  calculateOutsourcingBenchmark,
  calculateStaffingScenario,
  formatDuration,
  formatMonthRange
} from './src/calculations.js';
import { reportData, validateReportData } from './src/data.js';

const cloneData = () => structuredClone(reportData);

test('staffing scenario: 6 managers is a deficit', () => {
  const result = calculateStaffingScenario(6);
  assert.equal(result.teamCapacityHours, 42);
  assert.equal(result.workloadHoursPerManager, 8);
  assert.equal(result.status, 'deficit');
  assert.equal(result.capacityBalanceHours, -6);
});

test('staffing scenario: 7 managers is balance', () => {
  const result = calculateStaffingScenario(7);
  assert.equal(result.teamCapacityHours, 49);
  assert.equal(result.status, 'balance');
  assert.equal(result.capacityBalanceHours, 1);
  assert.ok(Math.abs(result.workloadHoursPerManager - 48 / 7) < 1e-10);
});

test('staffing scenario: 8 managers creates reserve', () => {
  const result = calculateStaffingScenario(8);
  assert.equal(result.teamCapacityHours, 56);
  assert.equal(result.status, 'reserve');
  assert.equal(result.capacityBalanceHours, 8);
});

test('staffing scenario handles zero daily demand without NaN or Infinity', () => {
  const data = cloneData();
  data.staffing.dailyUsefulWorkHours = 0;
  const result = calculateStaffingScenario(7, data);
  assert.equal(result.status, 'no-demand');
  assert.equal(result.utilizationPercent, 0);
  assert.equal(result.capacityBalancePercent, null);
});

test('scenario status threshold is explicit and measured against daily demand', () => {
  const balanced = calculateStaffingScenario(7);
  const reserve = calculateStaffingScenario(8);
  assert.equal(balanced.balanceThresholdPercent, 10);
  assert.ok(balanced.capacityBalancePercent <= balanced.balanceThresholdPercent);
  assert.ok(reserve.capacityBalancePercent > reserve.balanceThresholdPercent);
});

test('staffing scenario rejects non-positive and non-integer values', () => {
  assert.throws(() => calculateStaffingScenario(0), RangeError);
  assert.throws(() => calculateStaffingScenario(7.5), RangeError);
});

test('headcount calculation matches the task assumptions', () => {
  assert.deepEqual(calculateHeadcount(), {
    weeklyUsefulWorkHours: 336,
    baseHeadcountExact: 9.6,
    baseHeadcount: 10,
    headcountWithReserve: 12,
    headcount61: 8,
    reservePercent: 20
  });
});

test('calculations follow changed source values, not hard-coded original assumptions', () => {
  const data = cloneData();
  data.staffing.dailyUsefulWorkHours = 55;
  data.staffing.usefulHoursPerManagerPerShift = 8;
  data.staffing.reservePercent = 15;
  data.outsourcing.averageManagersOnShift = 8.5;
  data.outsourcing.recordedActivityHoursPerManagerPerDay = 5.5;

  const scenario = calculateStaffingScenario(7, data);
  const headcount = calculateHeadcount(data);
  const benchmark = calculateOutsourcingBenchmark(data);

  assert.equal(scenario.teamCapacityHours, 56);
  assert.equal(scenario.capacityBalanceHours, 1);
  assert.equal(scenario.status, 'balance');
  assert.equal(headcount.weeklyUsefulWorkHours, 385);
  assert.equal(headcount.baseHeadcount, 10);
  assert.equal(headcount.headcountWithReserve, 12);
  assert.equal(benchmark.requiredManagersOnShift, 6.875);
  assert.equal(benchmark.contractorManagersOnShift, 8.5);
  assert.equal(benchmark.estimatedRecordedActivityTeamHours, 46.75);
});

test('month change is calculated against the preceding month only', () => {
  const [june, july, august] = reportData.period.months;
  assert.equal(calculateMonthChange(june, null), null);
  const julyChange = calculateMonthChange(july, june);
  assert.ok(Math.abs(julyChange.warm - 38.04347826086956) < 1e-9);
  assert.ok(Math.abs(julyChange.hot - 55.55555555555556) < 1e-9);
  const augustChange = calculateMonthChange(august, july);
  assert.ok(Math.abs(augustChange.warm - 38.58267716535433) < 1e-9);
  assert.ok(Math.abs(augustChange.hot - 28.57142857142857) < 1e-9);
});

test('month change handles a previous zero without returning Infinity', () => {
  const result = calculateMonthChange(
    { warmContactsPerDay: 20, hotLeadsPerDay: 5 },
    { warmContactsPerDay: 0, hotLeadsPerDay: 0 }
  );
  assert.equal(result.warm, null);
  assert.equal(result.hot, null);
});

test('outsourcing benchmark compares shift size without equating activity time to useful hours', () => {
  const result = calculateOutsourcingBenchmark();
  assert.ok(Math.abs(result.requiredManagersOnShift - 48 / 7) < 1e-10);
  assert.equal(result.contractorManagersOnShift, 9.2);
  assert.ok(Math.abs(result.managerDifference - 2.3428571428571425) < 1e-10);
  assert.ok(Math.abs(result.differencePercent - 34.16666666666666) < 1e-9);
  assert.equal(result.recordedActivityHoursPerManager, 6.2);
  assert.ok(Math.abs(result.estimatedRecordedActivityTeamHours - 57.04) < 1e-10);
});

test('latest-month ratio is recalculated from warm and hot leads', () => {
  const data = cloneData();
  data.period.months.at(-1).warmContactsPerDay = 200;
  data.period.months.at(-1).hotLeadsPerDay = 20;
  assert.equal(calculateLatestWarmPerHotRatio(data), 10);
});

test('format helpers use data-driven values and localized labels', () => {
  assert.equal(formatDuration(520), '8 ч 40 мин');
  assert.equal(formatDuration(90), '1 ч 30 мин');
  assert.equal(formatDuration(45), '45 мин');
  assert.equal(formatMonthRange(reportData.period.months), 'Июнь — Август 2026');
  assert.equal(formatMonthRange([{ label: 'Сентябрь', year: 2026, id: 'sep' }]), 'Сентябрь 2026');
});

 test('source data validation accepts current dataset', () => {
  assert.equal(validateReportData(reportData), true);
});

test('source data validation rejects duplicate month identifiers and invalid funnel order', () => {
  const data = cloneData();
  data.period.months[1].id = data.period.months[0].id;
  data.funnel.warm.fullyPaid14Days = 90;
  assert.throws(() => validateReportData(data), /идентификатор месяца должен быть уникальным|значения этапов должны быть не возрастающими/);
});

test('source validation rejects impossible work schedules and fractional launch duration', () => {
  const data = cloneData();
  data.staffing.operatingDaysPerWeek = 5;
  data.staffing.shiftsPerEmployeePerWeek52 = 6;
  data.traffic.launchPeakDurationDays = 2.5;
  assert.throws(() => validateReportData(data), /не может превышать operatingDaysPerWeek|целое количество дней/);
});
