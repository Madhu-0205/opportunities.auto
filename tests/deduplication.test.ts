import { describe, expect, it } from 'vitest';
import { diceSimilarity } from '../src/core/deduplication/detector.js';

describe('diceSimilarity', () => {
  it('matches equal titles', () => expect(diceSimilarity('Software Intern', 'software intern')).toBe(1));
  it('recognizes similar titles', () => expect(diceSimilarity('Frontend Developer Intern', 'Front-end Development Internship')).toBeGreaterThan(0.6));
  it('rejects unrelated titles', () => expect(diceSimilarity('Data Scientist', 'Graphic Designer')).toBeLessThan(0.4));
});
