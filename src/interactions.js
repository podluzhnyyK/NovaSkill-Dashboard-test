import { reportData } from './data.js';
import { renderApp } from './render.js';
import { applyTheme, saveTheme } from './theme.js';

export function bindInteractions(state, data = reportData) {
  const update = () => renderApp(state, data);

  document.querySelector('#month-switcher').addEventListener('click', (event) => {
    const button = event.target.closest('[data-month]');
    if (!button || !data.period.months.some((month) => month.id === button.dataset.month)) return;
    state.selectedMonth = button.dataset.month;
    update();
  });

  document.querySelector('#monthly-chart').addEventListener('click', (event) => {
    const button = event.target.closest('[data-month]');
    if (!button || !data.period.months.some((month) => month.id === button.dataset.month)) return;
    state.selectedMonth = button.dataset.month;
    update();
  });

  document.querySelector('#funnel-switcher').addEventListener('click', (event) => {
    const button = event.target.closest('[data-funnel]');
    if (!button || !data.funnel[button.dataset.funnel]) return;
    state.selectedFunnel = button.dataset.funnel;
    update();
  });

  document.querySelector('#manager-slider').addEventListener('input', (event) => {
    state.managersOnShift = Number(event.target.value);
    update();
  });

  document.querySelector('#theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(state.theme);
    saveTheme(state.theme);
  });

  const recommendation = document.querySelector('#recommendation-details');
  const toggleRecommendation = (isOpen) => {
    state.recommendationOpen = isOpen;
    recommendation.hidden = !isOpen;
    document.querySelector('#recommendation-toggle').setAttribute('aria-expanded', String(isOpen));
    document.querySelector('#recommendation-toggle').innerHTML = isOpen
      ? 'Скрыть рекомендацию <span aria-hidden="true">−</span>'
      : 'Показать рекомендацию <span aria-hidden="true">↗</span>';
    if (isOpen) recommendation.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  };

  document.querySelector('#recommendation-toggle').addEventListener('click', () => {
    toggleRecommendation(!state.recommendationOpen);
  });
  document.querySelector('#recommendation-close').addEventListener('click', () => {
    toggleRecommendation(false);
    document.querySelector('#recommendation-toggle').focus();
  });
}
