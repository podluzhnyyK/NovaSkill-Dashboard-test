import { reportData, validateReportData } from './data.js';
import { state } from './state.js';
import { bindInteractions } from './interactions.js';
import { renderApp } from './render.js';
import { applyTheme, getInitialTheme } from './theme.js';

validateReportData(reportData);
state.theme = getInitialTheme();
applyTheme(state.theme);
renderApp(state, reportData);
bindInteractions(state, reportData);
