import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const render = await readFile(new URL('./src/render.js', import.meta.url), 'utf8');
const data = await readFile(new URL('./src/data.js', import.meta.url), 'utf8');

 test('business metrics are not duplicated as fixed values in the HTML', () => {
  for (const value of ['176', '18:30', '22:30', '420', '690', '86', '9,2', '6,2', '48 полезных часов', '64%']) {
    assert.equal(html.includes(value), false, `HTML must not contain fixed business value: ${value}`);
  }
});

test('HTML placeholders do not preserve original KPI deltas or a fixed selected month', () => {
  for (const fixedValue of ['+91% к июню', '+100% к июню', 'Август 2026']) {
    assert.equal(html.includes(fixedValue), false, `HTML must not contain stale initial value: ${fixedValue}`);
  }
  assert.match(html, /id="kpi-warm-delta">—<\/span>/);
  assert.match(html, /id="kpi-hot-delta">—<\/span>/);
  assert.match(html, /id="trend-selected-title">—<\/h3>/);
});

test('dynamic metric slots exist for operations, outsourcing, staffing and recommendations', () => {
  for (const id of [
    'kpi-evening-share', 'kpi-median-first-touch', 'peak-average-contacts', 'peak-max-contacts',
    'response-metrics', 'vendor-headcount', 'benchmark-required-count', 'benchmark-activity-total',
    'capacity-demand-value', 'headcount-base', 'headcount-reserve', 'recommendation-summary', 'decision-caveat'
  ]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
});

test('render layer derives labels and narrative from the data object', () => {
  for (const field of [
    'eveningShare', 'eveningStart', 'eveningEnd', 'launchAverageContactsPerDay', 'launchMaxContactsPerDay',
    'medianFirstTouchMinutes', 'automationFirstResponsePercent', 'dailyUsefulWorkHours', 'estimatedRecordedActivityTeamHours',
    'estimatedRecordedActivityTeamHours', 'reservePercent'
  ]) {
    assert.ok(render.includes(field), `render layer should use ${field}`);
  }
});

test('source file documents itself as the single editable business-data source', () => {
  assert.match(data, /Единый источник бизнес-данных NovaSkill/);
  assert.match(data, /изменяйте значения только в этом файле/);
  assert.match(data, /validateReportData/);
});

test('dashboard retains explicit analytical caveats', () => {
  assert.match(render, /не доказывает ни недозагрузку подрядчика, ни недостаточную производительность/);
  assert.match(html, /Что ещё нужно измерить до окончательного решения/);
  assert.match(html, /Стоимость подрядчика/);
});
