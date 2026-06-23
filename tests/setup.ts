process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/opportunities_test';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.API_KEY = 'test-api-key-which-is-long-enough';
process.env.ADMIN_API_KEY = 'test-admin-key-which-is-long-enough';
process.env.AI_ENRICHMENT_ENABLED = 'false';
