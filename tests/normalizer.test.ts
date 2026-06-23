import { describe, expect, it } from 'vitest';
import { baseNormalize, inferCategory, normalizeUrl } from '../src/core/normalizers/opportunity.js';

describe('opportunity normalization', () => {
  it('infers all important non-job categories', () => {
    expect(inferCategory({ title: 'Summer Software Internship' })).toBe('Internship');
    expect(inferCategory({ title: 'National Student Hackathon' })).toBe('Hackathon');
    expect(inferCategory({ title: 'Merit Scholarship 2026' })).toBe('Scholarship');
  });
  it('removes tracking parameters and fragments', () => {
    expect(normalizeUrl('https://example.com/apply/?utm_source=x&id=5#top')).toBe('https://example.com/apply?id=5');
  });
  it('detects remote work from location', () => {
    expect(baseNormalize({ title: 'Designer', location: 'Work from home' }, 'test', 'https://example.com').remote).toBe(true);
  });
});
