import test from 'node:test';
import assert from 'node:assert/strict';
import { applyTheme, getInitialTheme, saveTheme } from './src/theme.js';

function setupThemeEnvironment(savedTheme = null, prefersDark = false) {
  const storage = new Map();
  if (savedTheme) storage.set('novaskill-dashboard-theme', savedTheme);
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value))
  };
  globalThis.window = { matchMedia: () => ({ matches: prefersDark }) };
  const root = { dataset: {} };
  const meta = { attributes: {}, setAttribute(name, value) { this.attributes[name] = value; } };
  const button = { attributes: {}, dataset: {}, setAttribute(name, value) { this.attributes[name] = value; } };
  globalThis.document = {
    documentElement: root,
    querySelector(selector) {
      if (selector === 'meta[name="theme-color"]') return meta;
      if (selector === '#theme-toggle') return button;
      return null;
    }
  };
  return { storage, root, meta, button };
}

test('saved theme takes precedence over system preference', () => {
  setupThemeEnvironment('light', true);
  assert.equal(getInitialTheme(), 'light');
});

test('system dark preference is used when there is no saved choice', () => {
  setupThemeEnvironment(null, true);
  assert.equal(getInitialTheme(), 'dark');
});

test('theme application updates root attribute, browser color and button label', () => {
  const env = setupThemeEnvironment();
  applyTheme('dark');
  assert.equal(env.root.dataset.theme, 'dark');
  assert.equal(env.meta.attributes.content, '#111821');
  assert.equal(env.button.attributes['aria-label'], 'Включить светлую тему');
  saveTheme('dark');
  assert.equal(env.storage.get('novaskill-dashboard-theme'), 'dark');
});
