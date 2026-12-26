import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderApp } from './src/render.js';
import { reportData } from './src/data.js';

class FakeElement {
  constructor() {
    this.textContent = '';
    this.innerHTML = '';
    this.className = '';
    this.dataset = {};
    this.attributes = {};
    this.value = '';
    this.hidden = false;
    this.style = {
      gridTemplateColumns: '', flexWrap: '', background: '', width: '', left: '',
      setProperty(name, value) { this[name] = value; }
    };
    this.classList = {
      values: new Set(),
      toggle: (name, force) => {
        if (force) this.classList.values.add(name);
        else this.classList.values.delete(name);
      }
    };
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
}

const selectors = [
  '#hero-period','#hero-insight-copy','#hero-schedule-label','#recommendation-schedule-label','#trend-title','#operations-title','#funnel-title','#benchmark-title','#benchmark-manager-gap-label','#hero-side','#hero-shift-count','#hero-headcount-base','#hero-headcount-reserve','#hero-demand-note',
  '#data-mode-badge','#data-mode-label','#footer-period','#footer-source',
  '#kpi-warm','#kpi-hot','#kpi-month-label','#kpi-warm-delta','#kpi-hot-delta','#trend-selected-title','#monthly-chart','#trend-comparison','#month-switcher',
  '#kpi-evening-share','#kpi-evening-time','#kpi-median-first-touch','#kpi-median-status','#traffic-working-days','#traffic-evening-share','#traffic-evening-time','#traffic-donut','#traffic-donut-wrap',
  '#peak-average-contacts','#peak-max-contacts','#peak-max-hot','#peak-duration','#operating-days-title','#ratio-note','#launch-note','#response-metrics','#response-note-copy',
  '#vendor-headcount','#vendor-manager-unit','#vendor-total-headcount','#vendor-calls','#vendor-messages','#vendor-phone-minutes','#vendor-activity-hours',
  '#benchmark-required-count','#benchmark-required-unit','#benchmark-contractor-count','#benchmark-contractor-unit','#benchmark-manager-gap','#benchmark-manager-gap-percent','#benchmark-activity-per-manager','#benchmark-activity-total','#benchmark-activity-formula','#benchmark-required-fill','#benchmark-contractor-fill','#benchmark-warning','#vendor-footnote',
  '#funnel-mode-title','#funnel-base-count','#funnel-subtitle','#funnel-footnote','#funnel-bars','#funnel-insight',
  '#manager-slider','#slider-min-label','#slider-max-label','#manager-count','#staff-status','#staff-status-explain','#capacity-value','#capacity-demand-value','#capacity-target','#capacity-balance','#workload-value','#utilization-value','#team-capacity-value','#capacity-fill','#staffing-assumption',
  '#schedule-52-label','#schedule-reserve-label','#schedule-61-label','#headcount-base','#headcount-reserve','#headcount-61','#headcount-reserve-note',
  '#recommendation-intro','#recommendation-shift-count','#recommendation-headcount-range','#recommendation-summary','#priority-audit-copy','#priority-pilot-copy','#priority-reserve-copy','#decision-caveat'
];

function buildFakeDocument(data = reportData) {
  const elements = new Map(selectors.map((selector) => [selector, new FakeElement()]));
  const funnelButtons = ['warm', 'hot'].map((id) => Object.assign(new FakeElement(), { dataset: { funnel: id } }));
  const seriesMonths = [new FakeElement(), new FakeElement()];
  return {
    querySelector(selector) {
      const element = elements.get(selector);
      if (!element) throw new Error(`Unexpected selector: ${selector}`);
      return element;
    },
    querySelectorAll(selector) {
      if (selector === '[data-funnel]') return funnelButtons;
      if (selector === '.series-months') return seriesMonths;
      throw new Error(`Unexpected querySelectorAll: ${selector}`);
    },
    elements,
    funnelButtons,
    seriesMonths,
    data
  };
}

function cloneData() { return structuredClone(reportData); }

test('renderApp renders current source data in the initial scenario', () => {
  const fakeDocument = buildFakeDocument();
  globalThis.document = fakeDocument;
  const state = { selectedMonth: 'august', selectedFunnel: 'warm', managersOnShift: 7 };

  renderApp(state);

  assert.equal(fakeDocument.querySelector('#kpi-warm').textContent, '176');
  assert.equal(fakeDocument.querySelector('#kpi-hot').textContent, '18');
  assert.equal(fakeDocument.querySelector('#trend-selected-title').textContent, 'Август 2026');
  assert.match(fakeDocument.querySelector('#funnel-bars').innerHTML, />64</);
  assert.match(fakeDocument.querySelector('#funnel-bars').innerHTML, />18</);
  assert.match(fakeDocument.querySelector('#funnel-bars').innerHTML, />7</);
  assert.equal(fakeDocument.querySelector('#benchmark-required-count').textContent, '6,86');
  assert.equal(fakeDocument.querySelector('#benchmark-contractor-count').textContent, '9,2');
  assert.equal(fakeDocument.querySelector('#benchmark-manager-gap').textContent, '+2,34');
  assert.equal(fakeDocument.querySelector('#benchmark-manager-gap-percent').textContent, '+34,2%');
  assert.equal(fakeDocument.querySelector('#benchmark-activity-total').textContent, '≈57,0 чел.-ч');
  assert.equal(fakeDocument.querySelector('#capacity-value').textContent, '49');
  assert.equal(fakeDocument.querySelector('#capacity-demand-value').textContent, '48');
  assert.equal(fakeDocument.querySelector('#staff-status').textContent, 'Баланс мощности');
  assert.equal(fakeDocument.querySelector('#headcount-base').innerHTML, '10 <small>чел.</small>');
  assert.equal(fakeDocument.querySelector('#headcount-reserve').innerHTML, '12 <small>чел.</small>');
});

test('renderApp updates all dependent content when source values and month count change', () => {
  const data = cloneData();
  data.period.months.push({ id: 'september', label: 'Сентябрь', shortLabel: 'Сен', year: 2026, warmContactsPerDay: 230, hotLeadsPerDay: 25 });
  data.traffic.eveningShare = 72;
  data.traffic.eveningStart = '19:00';
  data.traffic.eveningEnd = '23:00';
  data.traffic.launchAverageContactsPerDay = 500;
  data.traffic.launchMaxContactsPerDay = 800;
  data.traffic.launchMaxHotLeadsPerDay = 100;
  data.traffic.launchPeakDurationDays = 3;
  data.response.medianFirstTouchMinutes = 90;
  data.response.responseWithinMinutes = 10;
  data.response.responseWithinWorkingHours = 2;
  data.response.responseWithinShortWindowPercent = 12;
  data.response.responseWithinWorkingWindowPercent = 47;
  data.response.automationFirstResponsePercent = 50;
  data.outsourcing.averageManagersOnShift = 8.5;
  data.outsourcing.contractorHeadcount = 11;
  data.outsourcing.recordedActivityHoursPerManagerPerDay = 5.5;
  data.staffing.dailyUsefulWorkHours = 55;
  data.staffing.usefulHoursPerManagerPerShift = 8;
  data.staffing.reservePercent = 15;
  data.staffing.operatingDaysPerWeek = 6;
  data.staffing.shiftsPerEmployeePerWeek52 = 4;
  data.staffing.shiftsPerEmployeePerWeek61 = 5;
  data.staffing.sliderMinManagers = 4;
  data.staffing.sliderMaxManagers = 10;
  data.staffing.defaultManagersOnShift = 7;
  data.funnel.baseContacts = 200;
  data.funnel.warm.dialogue = 70;
  data.funnel.warm.orderOrDeposit = 20;
  data.funnel.warm.fullyPaid14Days = 10;

  const fakeDocument = buildFakeDocument(data);
  globalThis.document = fakeDocument;
  const state = { selectedMonth: 'september', selectedFunnel: 'warm', managersOnShift: 7 };
  renderApp(state, data);

  assert.equal(fakeDocument.querySelector('#hero-period').textContent, 'ИЮНЬ — СЕНТЯБРЬ 2026');
  assert.equal(fakeDocument.querySelector('#trend-title').textContent, 'Входящий поток растёт относительно начала периода');
  assert.equal(fakeDocument.querySelector('#operations-title').textContent, 'Доля обращений в вечернем окне');
  assert.equal(fakeDocument.querySelector('#operating-days-title').textContent, 'Покрытие 6 дней в неделю');
  assert.equal(fakeDocument.querySelector('#kpi-warm').textContent, '230');
  assert.equal(fakeDocument.querySelector('#kpi-hot').textContent, '25');
  assert.match(fakeDocument.querySelector('#month-switcher').innerHTML, /data-month="september"/);
  assert.match(fakeDocument.querySelector('#monthly-chart').innerHTML, /Сен/);
  assert.equal(fakeDocument.querySelector('#kpi-evening-share').textContent, '72');
  assert.equal(fakeDocument.querySelector('#kpi-evening-time').textContent, '19:00–23:00');
  assert.equal(fakeDocument.querySelector('#kpi-median-first-touch').textContent, '1 ч 30 мин');
  assert.match(fakeDocument.querySelector('#launch-note').innerHTML, /55 полезных часах/);
  assert.match(fakeDocument.querySelector('#launch-note').innerHTML, /800 контактов/);
  assert.match(fakeDocument.querySelector('#launch-note').innerHTML, /примерно 3 дня/);
  assert.match(fakeDocument.querySelector('#priority-reserve-copy').textContent, /продолжительностью около 3 дней/);
  assert.match(fakeDocument.querySelector('#response-metrics').innerHTML, /12%/);
  assert.match(fakeDocument.querySelector('#response-metrics').innerHTML, /10 минут/);
  assert.equal(fakeDocument.querySelector('#vendor-headcount').textContent, '8,5');
  assert.equal(fakeDocument.querySelector('#benchmark-required-count').textContent, '6,88');
  assert.equal(fakeDocument.querySelector('#benchmark-activity-total').textContent, '≈46,8 чел.-ч');
  assert.equal(fakeDocument.querySelector('#capacity-demand-value').textContent, '55');
  assert.equal(fakeDocument.querySelector('#staff-status').textContent, 'Баланс мощности');
  assert.equal(fakeDocument.querySelector('#manager-slider').min, '4');
  assert.equal(fakeDocument.querySelector('#manager-slider').max, '10');
  assert.equal(fakeDocument.querySelector('#headcount-base').innerHTML, '11 <small>чел.</small>');
  assert.equal(fakeDocument.querySelector('#schedule-52-label').textContent, '4/2');
  assert.equal(fakeDocument.querySelector('#schedule-reserve-label').textContent, '4/2');
  assert.equal(fakeDocument.querySelector('#schedule-61-label').textContent, '5/1');
  assert.match(fakeDocument.querySelector('#recommendation-summary').textContent, /8,5 менеджера/);
  assert.match(fakeDocument.querySelector('#recommendation-summary').textContent, /55 полезным часам/);
  assert.match(fakeDocument.querySelector('#decision-caveat').innerHTML, /55 полезных часов/);
});

test('renderApp safely falls back to the last available month if selected month disappeared', () => {
  const data = cloneData();
  data.period.months = [data.period.months[0]];
  const fakeDocument = buildFakeDocument(data);
  globalThis.document = fakeDocument;
  const state = { selectedMonth: 'removed-month', selectedFunnel: 'hot', managersOnShift: 7 };
  renderApp(state, data);
  assert.equal(state.selectedMonth, 'june');
  assert.equal(fakeDocument.querySelector('#kpi-warm').textContent, '92');
  assert.equal(fakeDocument.querySelector('#trend-selected-title').textContent, 'Июнь 2026');
});

test('renderApp changes vendor comparison wording when contractor shift is below model need', () => {
  const data = cloneData();
  data.outsourcing.averageManagersOnShift = 5;
  const fakeDocument = buildFakeDocument(data);
  globalThis.document = fakeDocument;
  renderApp({ selectedMonth: 'august', selectedFunnel: 'warm', managersOnShift: 7 }, data);
  assert.equal(fakeDocument.querySelector('#benchmark-title').textContent, 'В смене подрядчика меньше людей, чем требует базовая модель');
  assert.equal(fakeDocument.querySelector('#benchmark-manager-gap-label').textContent, 'менеджера ниже расчётного ориентира');
  assert.match(fakeDocument.querySelector('#decision-caveat').innerHTML, /Разница составляет 27,1%/);
});

test('renderApp handles a zero-demand scenario without misleading zero-manager pilot text', () => {
  const data = cloneData();
  data.staffing.dailyUsefulWorkHours = 0;
  const fakeDocument = buildFakeDocument(data);
  globalThis.document = fakeDocument;
  renderApp({ selectedMonth: 'august', selectedFunnel: 'warm', managersOnShift: 7 }, data);
  assert.equal(fakeDocument.querySelector('#staff-status').textContent, 'Нет текущей нагрузки');
  assert.equal(fakeDocument.querySelector('#utilization-value').textContent, '0%');
  assert.match(fakeDocument.querySelector('#launch-note').innerHTML, /суточная потребность.*равна нулю/);
  assert.match(fakeDocument.querySelector('#priority-pilot-copy').textContent, /подтвердить/);
  assert.doesNotMatch(fakeDocument.querySelector('#decision-caveat').innerHTML, /0,0%/);
});
