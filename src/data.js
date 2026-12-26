/**
 * Единый источник бизнес-данных NovaSkill.
 *
 * Чтобы обновить отчёт, изменяйте значения только в этом файле.
 * Интерфейс, подписи, графики, сравнительные показатели и калькулятор
 * получают значения из reportData и не содержат собственных копий цифр.
 */
export const reportData = {
  meta: {
    sourceLabel: 'Условные данные CRM, телефонии и платформы курса',
    isDemo: true
  },
  period: {
    months: [
      { id: 'june', label: 'Июнь', shortLabel: 'Июн', year: 2026, warmContactsPerDay: 92, hotLeadsPerDay: 9 },
      { id: 'july', label: 'Июль', shortLabel: 'Июл', year: 2026, warmContactsPerDay: 127, hotLeadsPerDay: 14 },
      { id: 'august', label: 'Август', shortLabel: 'Авг', year: 2026, warmContactsPerDay: 176, hotLeadsPerDay: 18 }
    ]
  },
  traffic: {
    eveningShare: 64,
    eveningStart: '18:30',
    eveningEnd: '22:30',
    launchAverageContactsPerDay: 420,
    launchMaxContactsPerDay: 690,
    launchMaxHotLeadsPerDay: 86,
    launchPeakDurationDays: 2
  },
  outsourcing: {
    contractorHeadcount: 12,
    averageManagersOnShift: 9.2,
    callAttemptsPerManagerPerDay: 96,
    messagesPerManagerPerDay: 118,
    phoneMinutesPerManagerPerDay: 128,
    recordedActivityHoursPerManagerPerDay: 6.2
  },
  response: {
    medianFirstTouchMinutes: 520,
    responseWithinMinutes: 15,
    responseWithinWorkingHours: 3,
    responseWithinShortWindowPercent: 6,
    responseWithinWorkingWindowPercent: 34,
    automationFirstResponsePercent: 65
  },
  funnel: {
    baseContacts: 100,
    warm: { label: 'Тёплые контакты', shortLabel: 'Тёплые', dialogue: 64, orderOrDeposit: 18, fullyPaid14Days: 7 },
    hot: { label: 'Горячие заявки', shortLabel: 'Горячие', dialogue: 82, orderOrDeposit: 61, fullyPaid14Days: 43 }
  },
  staffing: {
    dailyUsefulWorkHours: 48,
    usefulHoursPerManagerPerShift: 7,
    operatingDaysPerWeek: 7,
    shiftsPerEmployeePerWeek52: 5,
    shiftsPerEmployeePerWeek61: 6,
    reservePercent: 20,
    balanceThresholdPercent: 10,
    sliderMinManagers: 3,
    sliderMaxManagers: 12,
    defaultManagersOnShift: 7
  }
};

/** Проверяет целостность источника до отрисовки интерфейса. */
export function validateReportData(data = reportData) {
  const errors = [];
  const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);
  const requireNumber = (value, path, { min = 0, max = Infinity, exclusiveMin = false } = {}) => {
    if (!isFiniteNumber(value) || (exclusiveMin ? value <= min : value < min) || value > max) {
      errors.push(`${path}: ожидается число ${exclusiveMin ? '>' : '≥'} ${min}${Number.isFinite(max) ? ` и ≤ ${max}` : ''}.`);
    }
  };

  if (!data || typeof data !== 'object') throw new TypeError('Источник данных должен быть объектом.');

  const months = data.period?.months;
  if (!Array.isArray(months) || months.length === 0) {
    errors.push('period.months: добавьте хотя бы один месяц.');
  } else {
    const ids = new Set();
    months.forEach((month, index) => {
      const prefix = `period.months[${index}]`;
      if (!month || typeof month !== 'object') {
        errors.push(`${prefix}: требуется объект месяца.`);
        return;
      }
      if (typeof month.id !== 'string' || !month.id.trim()) errors.push(`${prefix}.id: требуется непустой идентификатор.`);
      else if (ids.has(month.id)) errors.push(`${prefix}.id: идентификатор месяца должен быть уникальным.`);
      else ids.add(month.id);
      if (typeof month.label !== 'string' || !month.label.trim()) errors.push(`${prefix}.label: требуется название месяца.`);
      if (typeof month.shortLabel !== 'string' || !month.shortLabel.trim()) errors.push(`${prefix}.shortLabel: требуется короткое название месяца.`);
      requireNumber(month.year, `${prefix}.year`, { min: 2000 });
      requireNumber(month.warmContactsPerDay, `${prefix}.warmContactsPerDay`);
      requireNumber(month.hotLeadsPerDay, `${prefix}.hotLeadsPerDay`);
    });
  }

  const traffic = data.traffic ?? {};
  requireNumber(traffic.eveningShare, 'traffic.eveningShare', { max: 100 });
  requireNumber(traffic.launchAverageContactsPerDay, 'traffic.launchAverageContactsPerDay');
  requireNumber(traffic.launchMaxContactsPerDay, 'traffic.launchMaxContactsPerDay');
  requireNumber(traffic.launchMaxHotLeadsPerDay, 'traffic.launchMaxHotLeadsPerDay');
  requireNumber(traffic.launchPeakDurationDays, 'traffic.launchPeakDurationDays', { min: 1 });
  if (isFiniteNumber(traffic.launchPeakDurationDays) && !Number.isInteger(traffic.launchPeakDurationDays)) {
    errors.push('traffic.launchPeakDurationDays: требуется целое количество дней.');
  }
  if (isFiniteNumber(traffic.launchAverageContactsPerDay) && isFiniteNumber(traffic.launchMaxContactsPerDay) && traffic.launchMaxContactsPerDay < traffic.launchAverageContactsPerDay) {
    errors.push('traffic.launchMaxContactsPerDay: максимум не может быть меньше среднего значения.');
  }
  for (const key of ['eveningStart', 'eveningEnd']) {
    if (typeof traffic[key] !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(traffic[key])) {
      errors.push(`traffic.${key}: время должно быть в формате ЧЧ:ММ.`);
    }
  }

  const outsourcing = data.outsourcing ?? {};
  requireNumber(outsourcing.contractorHeadcount, 'outsourcing.contractorHeadcount', { min: 1 });
  requireNumber(outsourcing.averageManagersOnShift, 'outsourcing.averageManagersOnShift');
  requireNumber(outsourcing.callAttemptsPerManagerPerDay, 'outsourcing.callAttemptsPerManagerPerDay');
  requireNumber(outsourcing.messagesPerManagerPerDay, 'outsourcing.messagesPerManagerPerDay');
  requireNumber(outsourcing.phoneMinutesPerManagerPerDay, 'outsourcing.phoneMinutesPerManagerPerDay');
  requireNumber(outsourcing.recordedActivityHoursPerManagerPerDay, 'outsourcing.recordedActivityHoursPerManagerPerDay');

  const response = data.response ?? {};
  requireNumber(response.medianFirstTouchMinutes, 'response.medianFirstTouchMinutes');
  requireNumber(response.responseWithinMinutes, 'response.responseWithinMinutes', { min: 0, exclusiveMin: true });
  requireNumber(response.responseWithinWorkingHours, 'response.responseWithinWorkingHours', { min: 0, exclusiveMin: true });
  requireNumber(response.responseWithinShortWindowPercent, 'response.responseWithinShortWindowPercent', { max: 100 });
  requireNumber(response.responseWithinWorkingWindowPercent, 'response.responseWithinWorkingWindowPercent', { max: 100 });
  requireNumber(response.automationFirstResponsePercent, 'response.automationFirstResponsePercent', { max: 100 });

  const funnel = data.funnel ?? {};
  requireNumber(funnel.baseContacts, 'funnel.baseContacts', { min: 1 });
  for (const key of ['warm', 'hot']) {
    const item = funnel[key];
    if (!item || typeof item.label !== 'string' || !item.label.trim()) {
      errors.push(`funnel.${key}: требуется название воронки.`);
      continue;
    }
    const stages = ['dialogue', 'orderOrDeposit', 'fullyPaid14Days'];
    stages.forEach((stage) => requireNumber(item[stage], `funnel.${key}.${stage}`, { max: 100 }));
    if (stages.every((stage) => isFiniteNumber(item[stage])) &&
      !(item.dialogue >= item.orderOrDeposit && item.orderOrDeposit >= item.fullyPaid14Days)) {
      errors.push(`funnel.${key}: значения этапов должны быть не возрастающими.`);
    }
  }

  const staffing = data.staffing ?? {};
  requireNumber(staffing.dailyUsefulWorkHours, 'staffing.dailyUsefulWorkHours');
  requireNumber(staffing.usefulHoursPerManagerPerShift, 'staffing.usefulHoursPerManagerPerShift', { min: 0, exclusiveMin: true });
  requireNumber(staffing.operatingDaysPerWeek, 'staffing.operatingDaysPerWeek', { min: 0, exclusiveMin: true, max: 7 });
  requireNumber(staffing.shiftsPerEmployeePerWeek52, 'staffing.shiftsPerEmployeePerWeek52', { min: 0, exclusiveMin: true, max: 7 });
  requireNumber(staffing.shiftsPerEmployeePerWeek61, 'staffing.shiftsPerEmployeePerWeek61', { min: 0, exclusiveMin: true, max: 7 });
  requireNumber(staffing.reservePercent, 'staffing.reservePercent');
  requireNumber(staffing.balanceThresholdPercent, 'staffing.balanceThresholdPercent', { max: 100 });
  requireNumber(staffing.sliderMinManagers, 'staffing.sliderMinManagers', { min: 1 });
  requireNumber(staffing.sliderMaxManagers, 'staffing.sliderMaxManagers', { min: 1 });
  requireNumber(staffing.defaultManagersOnShift, 'staffing.defaultManagersOnShift', { min: 1 });
  for (const [key, value] of Object.entries({
    operatingDaysPerWeek: staffing.operatingDaysPerWeek,
    shiftsPerEmployeePerWeek52: staffing.shiftsPerEmployeePerWeek52,
    shiftsPerEmployeePerWeek61: staffing.shiftsPerEmployeePerWeek61,
    sliderMinManagers: staffing.sliderMinManagers,
    sliderMaxManagers: staffing.sliderMaxManagers,
    defaultManagersOnShift: staffing.defaultManagersOnShift
  })) {
    if (isFiniteNumber(value) && !Number.isInteger(value)) errors.push(`staffing.${key}: требуется целое число.`);
  }
  if (isFiniteNumber(staffing.sliderMinManagers) && isFiniteNumber(staffing.sliderMaxManagers) && staffing.sliderMinManagers > staffing.sliderMaxManagers) {
    errors.push('staffing.sliderMinManagers не может быть больше sliderMaxManagers.');
  }
  if (isFiniteNumber(staffing.operatingDaysPerWeek) && isFiniteNumber(staffing.shiftsPerEmployeePerWeek52) && staffing.shiftsPerEmployeePerWeek52 > staffing.operatingDaysPerWeek) {
    errors.push('staffing.shiftsPerEmployeePerWeek52 не может превышать operatingDaysPerWeek.');
  }
  if (isFiniteNumber(staffing.operatingDaysPerWeek) && isFiniteNumber(staffing.shiftsPerEmployeePerWeek61) && staffing.shiftsPerEmployeePerWeek61 > staffing.operatingDaysPerWeek) {
    errors.push('staffing.shiftsPerEmployeePerWeek61 не может превышать operatingDaysPerWeek.');
  }
  if (isFiniteNumber(staffing.defaultManagersOnShift) && isFiniteNumber(staffing.sliderMinManagers) && isFiniteNumber(staffing.sliderMaxManagers) &&
    (staffing.defaultManagersOnShift < staffing.sliderMinManagers || staffing.defaultManagersOnShift > staffing.sliderMaxManagers)) {
    errors.push('staffing.defaultManagersOnShift должен находиться в диапазоне слайдера.');
  }

  if (errors.length) throw new TypeError(`Ошибка в исходных данных NovaSkill:\n- ${errors.join('\n- ')}`);
  return true;
}

validateReportData();
