import { describe, expect, it } from 'vitest';
import { opportunityInputSchema } from '../src/core/validation/opportunity.js';

const valid = {
  title: 'Software Engineering Internship', company: 'Acme', description: 'Build useful production software with a supportive engineering team.',
  type: 'Internship', category: 'Internship', remote: true, skills: ['TypeScript'], tags: [], applyLink: 'https://acme.test/apply',
  sourceName: 'acme', sourceUrl: 'https://acme.test/jobs', verified: false, status: 'pending'
};

describe('opportunity schema', () => {
  it('accepts a valid opportunity', () => expect(opportunityInputSchema.parse(valid).title).toBe(valid.title));
  it('rejects unsafe or invalid links', () => expect(() => opportunityInputSchema.parse({ ...valid, applyLink: 'not-a-url' })).toThrow());
  it('rejects unknown categories', () => expect(() => opportunityInputSchema.parse({ ...valid, category: 'Course' })).toThrow());
});
