import { reportData } from './data.js';
import {
  calculateHeadcount,
  calculateLatestWarmPerHotRatio,
  calculateMonthChange,
  calculateOutsourcingBenchmark,
  calculateStaffingScenario,
  formatDuration,
  formatMonthRange,
  formatNumber,
  formatSignedHours
} from './calculations.js';

const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[character]));

function getSelectedMonth(state, data) {
  const selected = data.period.months.find((month) => month.id === state.selectedMonth);
  const fallback = data.period.months.at(-1);
  if (!selected) state.selectedMonth = fallback.id;
  return selected ?? fallback;
}

function renderMonthSwitcher(state, data) {
  $('#month-switcher').innerHTML = data.period.months.map((month) => {
    const selected = month.id === state.selectedMonth;
    return `<button type="button" class="switch-button ${selected ? 'is-active' : ''}" data-month="${escapeHtml(month.id)}" aria-pressed="${selected}">${escapeHtml(month.shortLabel)}</button>`;
  }).join('');
}

function renderHero(state, data) {
  const months = data.period.months;
  const range = formatMonthRange(months);
  const requiredManagers = Math.ceil(data.staffing.dailyUsefulWorkHours / data.staffing.usefulHoursPerManagerPerShift);
  const headcount = calculateHeadcount(data);
  const scheduleLabel = `${formatNumber(data.staffing.shiftsPerEmployeePerWeek52)}/${formatNumber(data.staffing.operatingDaysPerWeek - data.staffing.shiftsPerEmployeePerWeek52)}`;
  const current = getSelectedMonth(state, data);

  $('#hero-period').textContent = range.toUpperCase();
  $('#hero-insight-copy').innerHTML = `<strong>Главная зона роста — организация обработки.</strong> ${formatNumber(data.traffic.eveningShare)}% обращений приходят с ${escapeHtml(data.traffic.eveningStart)} до ${escapeHtml(data.traffic.eveningEnd)}, медиана до первого касания — ${escapeHtml(formatDuration(data.response.medianFirstTouchMinutes))}. При этом ${formatNumber(data.response.automationFirstResponsePercent)}% входящих сообщений сначала получает ответ только от автоматики. Одной численностью проблему не объяснить.`;
  $('#hero-shift-count').textContent = formatNumber(requiredManagers);
  $('#hero-headcount-base').textContent = formatNumber(headcount.baseHeadcount);
  $('#hero-schedule-label').textContent = scheduleLabel;
  $('#hero-headcount-reserve').textContent = formatNumber(headcount.headcountWithReserve);
  $('#hero-demand-note').textContent = `Расчёт по ${formatNumber(data.staffing.dailyUsefulWorkHours)} полезным часам в день`;
  $('#hero-side').setAttribute('aria-label', `Ключевой ориентир: ${requiredManagers} ${managerWord(requiredManagers)} в ежедневной смене`);
  $('#footer-period').textContent = `Данные условные · ${range}`;
  $('#footer-source').textContent = data.meta?.sourceLabel ?? 'Источник данных не указан';
  $('#data-mode-badge').textContent = data.meta?.isDemo === false ? 'ДАННЫЕ' : 'DEMO';
  $('#data-mode-label').textContent = data.meta?.isDemo === false ? 'Подключённый набор данных' : 'Демонстрационный набор данных';
}

function renderKpis(state, data) {
  const months = data.period.months;
  const selectedIndex = months.findIndex((month) => month.id === state.selectedMonth);
  const current = months[selectedIndex];
  const previous = months[selectedIndex - 1] ?? null;
  const change = calculateMonthChange(current, previous);
  const formatDelta = (value) => value === null || value === undefined
    ? 'Нет базы для сравнения'
    : `${value >= 0 ? '+' : ''}${formatNumber(value, 1)}% к ${previous.label.toLowerCase()}`;

  $('#kpi-warm').textContent = formatNumber(current.warmContactsPerDay);
  $('#kpi-hot').textContent = formatNumber(current.hotLeadsPerDay);
  $('#kpi-month-label').textContent = `${current.label} ${current.year}`;
  $('#kpi-warm-delta').textContent = formatDelta(change?.warm);
  $('#kpi-hot-delta').textContent = formatDelta(change?.hot);
  $('#kpi-warm-delta').className = `kpi-delta ${change?.warm === null || !change ? 'neutral' : change.warm >= 0 ? 'positive' : 'negative'}`;
  $('#kpi-hot-delta').className = `kpi-delta ${change?.hot === null || !change ? 'neutral' : change.hot >= 0 ? 'positive' : 'negative'}`;
  $('#trend-selected-title').textContent = `${current.label} ${current.year}`;
  const first = months[0];
  const last = months.at(-1);
  const warmDelta = last.warmContactsPerDay - first.warmContactsPerDay;
  const hotDelta = last.hotLeadsPerDay - first.hotLeadsPerDay;
  $('#trend-title').textContent = months.length === 1
    ? 'Динамика: доступен один период наблюдения'
    : warmDelta === 0 && hotDelta === 0
      ? 'Входящий поток не изменился относительно начала периода'
      : warmDelta >= 0 && hotDelta >= 0
        ? 'Входящий поток растёт относительно начала периода'
        : warmDelta <= 0 && hotDelta <= 0
          ? 'Входящий поток сокращается относительно начала периода'
          : 'Динамика входящего потока неоднородна';

  renderMonthSwitcher(state, data);
  renderTrendChart(state, data, current, previous, change);
}

function renderTrendChart(state, data, current, previous, change) {
  const months = data.period.months;
  const maxWarm = Math.max(1, ...months.map((month) => month.warmContactsPerDay));
  const maxHot = Math.max(1, ...months.map((month) => month.hotLeadsPerDay));

  $('#monthly-chart').innerHTML = `
    <div class="chart-series chart-series-warm">
      <div class="series-title"><span class="series-color warm-dot"></span><span>Тёплые контакты</span><small>контактов / день</small></div>
      <div class="series-months">${months.map((month) => {
        const selected = month.id === state.selectedMonth;
        const width = (month.warmContactsPerDay / maxWarm) * 100;
        return `<button class="month-column ${selected ? 'is-selected' : ''}" type="button" data-month="${escapeHtml(month.id)}" aria-pressed="${selected}" aria-label="${escapeHtml(month.label)} ${month.year}: ${formatNumber(month.warmContactsPerDay)} тёплых контактов в день">
          <span class="bar-value">${formatNumber(month.warmContactsPerDay)}</span><span class="bar-track"><i class="bar-fill warm-fill" style="width:${width}%"></i></span><span class="bar-month">${escapeHtml(month.shortLabel)}</span>
        </button>`;
      }).join('')}</div>
    </div>
    <div class="chart-series chart-series-hot">
      <div class="series-title"><span class="series-color hot-dot"></span><span>Горячие заявки</span><small>заявок / день</small></div>
      <div class="series-months">${months.map((month) => {
        const selected = month.id === state.selectedMonth;
        const width = (month.hotLeadsPerDay / maxHot) * 100;
        return `<button class="month-column ${selected ? 'is-selected' : ''}" type="button" data-month="${escapeHtml(month.id)}" aria-pressed="${selected}" aria-label="${escapeHtml(month.label)} ${month.year}: ${formatNumber(month.hotLeadsPerDay)} горячих заявок в день">
          <span class="bar-value">${formatNumber(month.hotLeadsPerDay)}</span><span class="bar-track"><i class="bar-fill hot-fill" style="width:${width}%"></i></span><span class="bar-month">${escapeHtml(month.shortLabel)}</span>
        </button>`;
      }).join('')}</div>
    </div>`;
  document.querySelectorAll('.series-months').forEach((series) => {
    series.style.gridTemplateColumns = `repeat(${Math.min(months.length, 6)}, minmax(0, 1fr))`;
  });
  $('#month-switcher').style.flexWrap = 'wrap';

  const comparison = $('#trend-comparison');
  if (!previous) {
    comparison.innerHTML = `<span class="callout-icon">●</span><span>${escapeHtml(current.label)} — первая точка наблюдения, предыдущего месяца для сравнения нет.</span>`;
    return;
  }

  const warmText = change.warm === null ? 'нет базы для расчёта' : `${change.warm >= 0 ? '+' : ''}${formatNumber(change.warm, 1)}%`;
  const hotText = change.hot === null ? 'нет базы для расчёта' : `${change.hot >= 0 ? '+' : ''}${formatNumber(change.hot, 1)}%`;
  comparison.innerHTML = `<span class="callout-icon">↗</span><span>К ${escapeHtml(previous.label.toLowerCase())} объём тёплых контактов изменился на <strong>${warmText}</strong>, горячих заявок — на <strong>${hotText}</strong>.</span>`;
}

function renderOperations(data) {
  const { traffic, staffing, response } = data;
  const peakDays = traffic.launchPeakDurationDays;
  const monthForRatio = data.period.months.at(-1);
  const ratio = calculateLatestWarmPerHotRatio(data);
  const totalManagersRequired = Math.ceil(staffing.dailyUsefulWorkHours / staffing.usefulHoursPerManagerPerShift);

  $('#kpi-evening-share').textContent = formatNumber(traffic.eveningShare, 1);
  $('#kpi-evening-time').textContent = `${traffic.eveningStart}–${traffic.eveningEnd}`;
  $('#kpi-median-first-touch').textContent = formatDuration(response.medianFirstTouchMinutes);
  $('#kpi-median-status').textContent = 'Контроль SLA';
  $('#traffic-working-days').textContent = `${formatNumber(staffing.operatingDaysPerWeek)} ${pluralizeRu(staffing.operatingDaysPerWeek, 'день', 'дня', 'дней')} в неделю`;
  $('#operations-title').textContent = 'Доля обращений в вечернем окне';
  $('#operating-days-title').textContent = `Покрытие ${formatNumber(staffing.operatingDaysPerWeek)} ${pluralizeRu(staffing.operatingDaysPerWeek, 'день', 'дня', 'дней')} в неделю`;
  $('#traffic-evening-share').textContent = `${formatNumber(traffic.eveningShare, 1)}%`;
  $('#traffic-evening-time').textContent = `${traffic.eveningStart}–${traffic.eveningEnd}`;
  $('#traffic-donut').style.background = `conic-gradient(var(--blue) 0 ${traffic.eveningShare}%, var(--chart-track) ${traffic.eveningShare}% 100%)`;
  $('#traffic-donut-wrap').setAttribute('aria-label', `${formatNumber(traffic.eveningShare, 1)} процентов контактов поступают с ${traffic.eveningStart} до ${traffic.eveningEnd}`);
  $('#peak-average-contacts').textContent = formatNumber(traffic.launchAverageContactsPerDay);
  $('#peak-max-contacts').textContent = formatNumber(traffic.launchMaxContactsPerDay);
  $('#peak-max-hot').textContent = formatNumber(traffic.launchMaxHotLeadsPerDay);
  $('#peak-duration').textContent = `${formatNumber(peakDays)} ${pluralizeRu(peakDays, 'день', 'дня', 'дней')}`;
  $('#ratio-note').innerHTML = ratio === null
    ? `В ${escapeHtml(monthForRatio.label.toLowerCase())} отношение тёплых контактов к горячим заявкам рассчитать нельзя: горячих заявок нет.`
    : `В ${escapeHtml(monthForRatio.label.toLowerCase())} на одну горячую заявку приходится примерно <strong>${formatNumber(ratio, 1)} тёплого контакта</strong>.`;
  $('#launch-note').innerHTML = staffing.dailyUsefulWorkHours === 0
    ? `<strong>Важно для планирования:</strong> в текущем наборе данных суточная потребность в полезной работе равна нулю. Перед расчётом численности необходимо подтвердить исходные нормативы и объём потока. Пиковые значения запуска: в среднем ${formatNumber(traffic.launchAverageContactsPerDay)} контактов, максимум — ${formatNumber(traffic.launchMaxContactsPerDay)} контактов и до ${formatNumber(traffic.launchMaxHotLeadsPerDay)} горячих заявок за день.`
    : `<strong>Важно для планирования:</strong> расчёт смены из ${formatNumber(totalManagersRequired)} ${managerWord(totalManagersRequired)} основан на потребности в ${formatNumber(staffing.dailyUsefulWorkHours)} полезных часах в день и не переносится автоматически на пиковые дни запуска. В такие дни поток составляет в среднем ${formatNumber(traffic.launchAverageContactsPerDay)} контактов, максимум — ${formatNumber(traffic.launchMaxContactsPerDay)} контактов и до ${formatNumber(traffic.launchMaxHotLeadsPerDay)} горячих заявок в день в течение примерно ${formatNumber(peakDays)} ${pluralizeRu(peakDays, 'день', 'дня', 'дней')}. Отдельную численность нельзя достоверно определить без данных о времени обработки и распределении обращений по часам. Поэтому внешний подрядчик рассматривается как временный резерв.`;

  $('#response-metrics').innerHTML = [
    { value: response.responseWithinShortWindowPercent, label: `получили ответ за ${formatNumber(response.responseWithinMinutes)} ${pluralizeRu(response.responseWithinMinutes, 'минуту', 'минуты', 'минут')}`, className: '' },
    { value: response.responseWithinWorkingWindowPercent, label: `получили ответ за ${formatNumber(response.responseWithinWorkingHours)} ${pluralizeRu(response.responseWithinWorkingHours, 'рабочий час', 'рабочих часа', 'рабочих часов')}`, className: '' },
    { value: response.automationFirstResponsePercent, label: 'входящих сообщений сначала получает ответ только от автоматики', className: ' metric-track-muted' }
  ].map((metric) => `<div class="response-metric"><div class="response-head"><strong>${formatNumber(metric.value, 1)}%</strong><span>${metric.label}</span></div><div class="metric-track${metric.className}"><i style="width:${metric.value}%"></i></div></div>`).join('');
  $('#response-note-copy').textContent = `Доли ответов за ${formatNumber(response.responseWithinMinutes)} ${pluralizeRu(response.responseWithinMinutes, 'минуту', 'минуты', 'минут')} и за ${formatNumber(response.responseWithinWorkingHours)} ${pluralizeRu(response.responseWithinWorkingHours, 'рабочий час', 'рабочих часа', 'рабочих часов')} показаны отдельно: в исходных данных не уточнено, являются ли интервалы взаимоисключающими. Медиана ${formatDuration(response.medianFirstTouchMinutes)} относится к первому касанию, но не уточняет, было ли оно автоматическим или человеческим. Поэтому для пилота важно отдельно измерять время до первого ответа менеджера.`;
}

function renderOutsourcingBenchmark(data) {
  const result = calculateOutsourcingBenchmark(data);
  const scaleMaximum = Math.max(result.requiredManagersOnShift, result.contractorManagersOnShift, 1) * 1.12;
  const activityTotal = formatNumber(result.estimatedRecordedActivityTeamHours, 1, 1);
  const gapText = result.managerDifference >= 0 ? '+' : '−';
  const differenceText = result.differencePercent === null
    ? '—'
    : `${result.differencePercent >= 0 ? '+' : ''}${formatNumber(result.differencePercent, 1)}%`;

  $('#vendor-headcount').textContent = formatNumber(result.contractorManagersOnShift, 1);
  $('#vendor-manager-unit').textContent = managerWord(result.contractorManagersOnShift);
  $('#vendor-total-headcount').textContent = formatNumber(result.contractorHeadcount);
  $('#vendor-calls').textContent = formatNumber(result.callAttemptsPerManagerPerDay);
  $('#vendor-messages').textContent = formatNumber(result.messagesPerManagerPerDay);
  $('#vendor-phone-minutes').textContent = formatNumber(result.phoneMinutesPerManagerPerDay);
  $('#vendor-activity-hours').textContent = formatNumber(result.recordedActivityHoursPerManager, 1);
  $('#benchmark-required-count').textContent = formatNumber(result.requiredManagersOnShift, 2);
  $('#benchmark-required-unit').textContent = managerWord(result.requiredManagersOnShift);
  $('#benchmark-contractor-count').textContent = formatNumber(result.contractorManagersOnShift, 1);
  $('#benchmark-contractor-unit').textContent = managerWord(result.contractorManagersOnShift);
  $('#benchmark-manager-gap').textContent = `${gapText}${formatNumber(Math.abs(result.managerDifference), 2)}`;
  $('#benchmark-manager-gap-percent').textContent = differenceText;
  $('#benchmark-title').textContent = result.managerDifference > 0
    ? 'В смене подрядчика больше людей, чем требует базовая модель'
    : result.managerDifference < 0
      ? 'В смене подрядчика меньше людей, чем требует базовая модель'
      : 'Численность смены соответствует базовой модели';
  $('#benchmark-manager-gap-label').textContent = result.managerDifference > 0
    ? 'менеджера сверх расчётного ориентира'
    : result.managerDifference < 0 ? 'менеджера ниже расчётного ориентира' : 'разница с расчётным ориентиром';
  $('#benchmark-activity-per-manager').textContent = `${formatNumber(result.recordedActivityHoursPerManager, 1)} ч`;
  $('#benchmark-activity-total').textContent = `≈${activityTotal} чел.-ч`;
  $('#benchmark-activity-formula').textContent = `оценка активности всей смены за день (${formatNumber(result.contractorManagersOnShift, 1)} × ${formatNumber(result.recordedActivityHoursPerManager, 1)})`;
  $('#benchmark-required-fill').style.width = `${(result.requiredManagersOnShift / scaleMaximum) * 100}%`;
  $('#benchmark-contractor-fill').style.width = `${(result.contractorManagersOnShift / scaleMaximum) * 100}%`;
  $('#benchmark-warning').innerHTML = `<strong>Не смешивать показатели:</strong> ${formatNumber(result.estimatedRecordedActivityTeamHours, 1, 1)} человеко-часов зафиксированной активности нельзя напрямую приравнять к ${formatNumber(data.staffing.dailyUsefulWorkHours)} полезным часам расчётной модели. Методика учёта активности не раскрыта. Это повод запросить детализацию у подрядчика, а не доказательство избыточного штата.`;
  $('#vendor-footnote').textContent = `Сравнение показывает разницу между сменой из ${formatNumber(result.contractorManagersOnShift, 1)} ${managerWord(result.contractorManagersOnShift)} и расчётной потребностью, но само по себе не доказывает ни недозагрузку подрядчика, ни недостаточную производительность его команды.`;
}

function renderFunnel(state, data) {
  const funnelKeys = ['warm', 'hot'];
  if (!funnelKeys.includes(state.selectedFunnel) || !data.funnel[state.selectedFunnel]) state.selectedFunnel = 'warm';
  const funnel = data.funnel[state.selectedFunnel];
  const stages = [
    { key: 'dialogue', label: 'Начали диалог', hint: 'вступили в коммуникацию' },
    { key: 'orderOrDeposit', label: 'Заказ или внесение денег', hint: 'оформили заказ / внесли оплату' },
    { key: 'fullyPaid14Days', label: 'Полностью оплатили за 14 дней', hint: 'завершили оплату' }
  ];

  $('#funnel-mode-title').textContent = funnel.label;
  const warmPaid = data.funnel.warm.fullyPaid14Days;
  const hotPaid = data.funnel.hot.fullyPaid14Days;
  $('#funnel-title').textContent = hotPaid > warmPaid
    ? 'Горячие заявки чаще доходят до полной оплаты'
    : warmPaid > hotPaid
      ? 'Тёплые контакты чаще доходят до полной оплаты'
      : 'Доля полной оплаты одинакова по типам обращений';
  $('#funnel-base-count').textContent = `База сравнения: ${formatNumber(data.funnel.baseContacts)} контактов`;
  $('#funnel-subtitle').textContent = `Сколько контактов доходит до каждого этапа из ${formatNumber(data.funnel.baseContacts)} исходных обращений.`;
  $('#funnel-footnote').textContent = `Значения на каждом этапе рассчитаны от первоначальных ${formatNumber(data.funnel.baseContacts)} контактов, а не от предыдущего этапа.`;
  $('#funnel-bars').innerHTML = stages.map((stage, index) => {
    const value = funnel[stage.key];
    return `<div class="funnel-row">
      <div class="funnel-stage-copy"><span class="funnel-step">0${index + 1}</span><div><strong>${stage.label}</strong><small>${stage.hint}</small></div></div>
      <div class="funnel-track"><i class="funnel-fill funnel-fill-${index + 1}" style="width:${value}%"></i></div>
      <strong class="funnel-value">${formatNumber(value, 1)}<small>%</small></strong>
    </div>`;
  }).join('');
  $('#funnel-insight').innerHTML = `<span class="funnel-insight-icon">↳</span><p>Из ${formatNumber(data.funnel.baseContacts)} ${escapeHtml(funnel.label.toLowerCase())} полностью оплачивают программу в течение 14 дней — <strong>${formatNumber(funnel.fullyPaid14Days)}</strong>.</p>`;
  document.querySelectorAll('[data-funnel]').forEach((button) => {
    const selected = button.dataset.funnel === state.selectedFunnel;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

function renderStaffing(state, data) {
  const { staffing } = data;
  const minManagers = staffing.sliderMinManagers;
  const maxManagers = staffing.sliderMaxManagers;
  state.managersOnShift = Math.min(maxManagers, Math.max(minManagers, Number(state.managersOnShift) || staffing.defaultManagersOnShift));
  const result = calculateStaffingScenario(state.managersOnShift, data);
  const slider = $('#manager-slider');
  const statusMap = {
    deficit: { label: 'Дефицит мощности', className: 'status-deficit', message: `Не хватает ${formatNumber(Math.abs(result.capacityBalanceHours), 1)} полезных часов` },
    balance: { label: 'Баланс мощности', className: 'status-balanced', message: result.capacityBalanceHours === 0 ? 'Мощность равна потребности' : `Запас ${formatNumber(result.capacityBalanceHours, 1)} ч · ${formatNumber(result.capacityBalancePercent, 1)}%` },
    reserve: { label: 'Резерв мощности', className: 'status-reserve', message: `Запас ${formatNumber(result.capacityBalanceHours, 1)} ч · ${formatNumber(result.capacityBalancePercent, 1)}%` },
    'no-demand': { label: 'Нет текущей нагрузки', className: 'status-reserve', message: 'При нулевой потребности расчётная загрузка равна нулю' }
  };
  const status = statusMap[result.status];
  const headcount = calculateHeadcount(data);
  const maxTeamCapacity = maxManagers * staffing.usefulHoursPerManagerPerShift;
  const visualWidth = maxTeamCapacity === 0 ? 0 : Math.min(100, (result.teamCapacityHours / maxTeamCapacity) * 100);
  const targetWidth = maxTeamCapacity === 0 ? 0 : Math.min(100, (staffing.dailyUsefulWorkHours / maxTeamCapacity) * 100);

  slider.min = String(minManagers);
  slider.max = String(maxManagers);
  slider.value = String(state.managersOnShift);
  slider.style.setProperty('--range-progress', `${((state.managersOnShift - minManagers) / Math.max(1, maxManagers - minManagers)) * 100}%`);
  $('#slider-min-label').textContent = `${formatNumber(minManagers)} ${managerWord(minManagers)}`;
  $('#slider-max-label').textContent = `${formatNumber(maxManagers)} ${managerWord(maxManagers)}`;
  $('#manager-count').textContent = String(state.managersOnShift);
  $('#staff-status').textContent = status.label;
  $('#staff-status').className = `status-tag ${status.className}`;
  $('#staff-status-explain').textContent = status.message;
  $('#capacity-value').textContent = formatNumber(result.teamCapacityHours);
  $('#capacity-demand-value').textContent = formatNumber(staffing.dailyUsefulWorkHours);
  $('#capacity-target').style.left = `${targetWidth}%`;
  $('#capacity-target').setAttribute('title', `Потребность — ${formatNumber(staffing.dailyUsefulWorkHours)} полезных часов`);
  $('#capacity-balance').textContent = `${formatSignedHours(result.capacityBalanceHours)} к потребности`;
  $('#workload-value').textContent = `${formatNumber(result.workloadHoursPerManager, 2)} ч`;
  $('#utilization-value').textContent = result.demandHours === 0 ? '0%' : `${formatNumber(result.utilizationPercent, 1)}%`;
  $('#team-capacity-value').textContent = `${formatNumber(result.teamCapacityHours)} ч`;
  $('#capacity-fill').style.width = `${visualWidth}%`;
  $('#capacity-fill').dataset.status = result.status;

  $('#staffing-assumption').innerHTML = `Исходное допущение: ${formatNumber(staffing.dailyUsefulWorkHours)} полезных часов работы в день, ${formatNumber(staffing.usefulHoursPerManagerPerShift)} полезных часов на менеджера за смену. Статус «Баланс» означает запас мощности до ${formatNumber(staffing.balanceThresholdPercent)}% от потребности включительно; «Резерв» — запас более ${formatNumber(staffing.balanceThresholdPercent)}%. Это условная граница сценарного калькулятора, а не норматив из исходных данных.`;
  $('#schedule-52-label').textContent = `${formatNumber(staffing.shiftsPerEmployeePerWeek52)}/${formatNumber(staffing.operatingDaysPerWeek - staffing.shiftsPerEmployeePerWeek52)}`;
  $('#schedule-reserve-label').textContent = `${formatNumber(staffing.shiftsPerEmployeePerWeek52)}/${formatNumber(staffing.operatingDaysPerWeek - staffing.shiftsPerEmployeePerWeek52)}`;
  $('#schedule-61-label').textContent = `${formatNumber(staffing.shiftsPerEmployeePerWeek61)}/${formatNumber(staffing.operatingDaysPerWeek - staffing.shiftsPerEmployeePerWeek61)}`;
  $('#headcount-base').innerHTML = `${formatNumber(headcount.baseHeadcount)} <small>чел.</small>`;
  $('#headcount-reserve').innerHTML = `${formatNumber(headcount.headcountWithReserve)} <small>чел.</small>`;
  $('#headcount-61').innerHTML = `${formatNumber(headcount.headcount61)} <small>чел.</small>`;
  $('#headcount-reserve-note').innerHTML = `<strong>Допущение модели:</strong> резерв ${formatNumber(staffing.reservePercent)}% добавлен расчётно, так как исходные данные не задают норматив на отпуска и болезни. Это штатный резерв сверх базовой численности, а не дополнительное число менеджеров в каждой смене.`;
}

function pluralizeRu(value, one, few, many) {
  const absolute = Math.abs(Number(value));
  if (!Number.isInteger(absolute)) return few;
  const lastTwo = absolute % 100;
  const last = absolute % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

function managerWord(value) {
  return pluralizeRu(value, 'менеджер', 'менеджера', 'менеджеров');
}

function renderRecommendation(data) {
  const staffing = data.staffing;
  const benchmark = calculateOutsourcingBenchmark(data);
  const headcount = calculateHeadcount(data);
  const requiredManagers = Math.ceil(benchmark.requiredManagersOnShift);
  const difference = benchmark.managerDifference;
  const differenceText = `${difference >= 0 ? '+' : '−'}${formatNumber(Math.abs(difference), 2)}`;
  const activityTotal = formatNumber(benchmark.estimatedRecordedActivityTeamHours, 1, 1);

  $('#recommendation-intro').textContent = staffing.dailyUsefulWorkHours === 0
    ? 'В текущем сценарии полезная нагрузка равна нулю. Перед расчётом штата необходимо подтвердить объём входящего потока и норматив полезной работы.'
    : `Сначала сопоставить фактическую загрузку и SLA подрядчика с расчётной потребностью. Затем проверить собственную смену из ${formatNumber(requiredManagers)} ${managerWord(requiredManagers)}; подрядчика сохранить как резерв на пики запусков.`;
  $('#recommendation-shift-count').textContent = formatNumber(requiredManagers);
  $('#recommendation-schedule-label').textContent = `${formatNumber(staffing.shiftsPerEmployeePerWeek52)}/${formatNumber(staffing.operatingDaysPerWeek - staffing.shiftsPerEmployeePerWeek52)}`;
  $('#recommendation-headcount-range').textContent = `${formatNumber(headcount.baseHeadcount)}–${formatNumber(headcount.headcountWithReserve)}`;
  $('#recommendation-summary').textContent = staffing.dailyUsefulWorkHours === 0
    ? `При нулевой расчётной потребности штатный расчёт даёт нулевую численность. Это не означает, что сотрудники не нужны: сначала необходимо подтвердить исходные данные о потоке и полезной нагрузке.`
    : `Данные пока не доказывают, что NovaSkill нужно просто увеличить или заменить команду. В смене подрядчика в среднем ${formatNumber(benchmark.contractorManagersOnShift, 1)} ${managerWord(benchmark.contractorManagersOnShift)} против ${formatNumber(benchmark.requiredManagersOnShift, 2)} ${managerWord(benchmark.requiredManagersOnShift)} по базовой расчётной модели. Разница составляет ${differenceText} менеджера. Одновременно у подрядчика зафиксировано ${formatNumber(benchmark.recordedActivityHoursPerManager, 1)} часа активности на менеджера — около ${activityTotal} человеко-часов на смену такого размера. Но этот показатель нельзя напрямую приравнивать к ${formatNumber(staffing.dailyUsefulWorkHours)} полезным часам потребности без понимания методики учёта. Поэтому первый шаг — проверить состав активности, покрытие окна ${data.traffic.eveningStart}–${data.traffic.eveningEnd} и фактическое время до ответа человека. После этого можно сравнить подрядчика с пилотной собственной сменой из ${formatNumber(requiredManagers)} ${managerWord(requiredManagers)}.`;
  $('#priority-audit-copy').textContent = `Разобрать, что входит в ${formatNumber(benchmark.recordedActivityHoursPerManager, 1)} часа активности: разговоры, переписка, ожидание и работа с карточкой лида. Проверить фактическое покрытие ${data.traffic.eveningStart}–${data.traffic.eveningEnd}.`;
  $('#priority-pilot-copy').textContent = staffing.dailyUsefulWorkHours === 0
    ? 'Сначала подтвердить, что нулевая потребность не является пропуском или ошибкой исходных данных. После этого пересчитать размер пилотной смены.'
    : `Проверить собственную смену из ${formatNumber(requiredManagers)} ${managerWord(requiredManagers)} на сопоставимом потоке. Сравнивать человеческий ответ, полную оплату за 14 дней и затраты на оплаченного клиента.`;
  $('#priority-reserve-copy').textContent = `На пики запусков продолжительностью около ${formatNumber(data.traffic.launchPeakDurationDays)} ${(data.traffic.launchPeakDurationDays === 1 ? 'дня' : 'дней')} временно подключать подрядчика: потребность в людях для таких дней пока не рассчитана.`;
  const gapCaveat = benchmark.differencePercent === null
    ? 'Относительную разницу численности нельзя рассчитать при нулевой потребности.'
    : `Разница составляет ${formatNumber(Math.abs(benchmark.differencePercent), 1)}% — это сравнение численности, а не доказательство недозагрузки.`;
  $('#decision-caveat').innerHTML = `<strong>Ограничение вывода.</strong> В смене подрядчика ${formatNumber(benchmark.contractorManagersOnShift, 1)} ${managerWord(benchmark.contractorManagersOnShift)} против расчётной потребности ${formatNumber(benchmark.requiredManagersOnShift, 2)}. ${gapCaveat} Оценка ${activityTotal} человеко-часов активности и ${formatNumber(staffing.dailyUsefulWorkHours)} полезных часов потребности получена по разным показателям. Данные обосновывают аудит процесса и пилот, но не доказывают финансовую окупаемость собственной команды. Полный отказ от подрядчика стоит рассматривать только после сравнения качества, производительности и затрат на сопоставимом потоке.`;
}

export function renderApp(state, data = reportData) {
  renderHero(state, data);
  renderKpis(state, data);
  renderOperations(data);
  renderOutsourcingBenchmark(data);
  renderFunnel(state, data);
  renderStaffing(state, data);
  renderRecommendation(data);
}
