import { expect, test } from 'bun:test';
import { formatAverageTPS, responseModelNotice } from '../src/features/usage/eventPresentation';

test('average TPS uses the full request duration in seconds', () => {
  expect(formatAverageTPS(3000, 30000)).toBe('100.00');
  expect(formatAverageTPS(500, 10050)).toBe('49.75');
});

test('average TPS hides invalid measurements', () => {
  for (const value of [0, -1, NaN, Infinity]) {
    expect(formatAverageTPS(value, 1000)).toBe('-');
    expect(formatAverageTPS(100, value)).toBe('-');
  }
});

test('model notices distinguish substitutions and explicit blocks using backend matching rules', () => {
  const event = { model: 'gpt-5.4(high)', response_model: 'GPT-5.4-2026-05-13' };
  expect(responseModelNotice(event)).toBeNull();
  expect(
    responseModelNotice({ model: 'vendor/gemini-2.5-pro', response_model: 'gemini-2.5-pro-001' })
  ).toBeNull();
  expect(
    responseModelNotice({
      model: 'claude-sonnet-4-latest',
      response_model: 'claude-sonnet-4-20260513',
    })
  ).toBeNull();
  expect(responseModelNotice({ ...event, response_model: '' })).toBeNull();
  expect(responseModelNotice({ ...event, response_model: 'gpt-5.4-mini' })).toBe('mismatch');
  expect(
    responseModelNotice({ model: 'gpt-5.4-2026-05-13', response_model: 'gpt-5.4-2026-06-01' })
  ).toBe('mismatch');
  expect(responseModelNotice({ ...event, error_code: 'response_model_mismatch' })).toBe('blocked');
  expect(responseModelNotice({ ...event, error_code: 'Bad Gateway' })).toBeNull();
});
