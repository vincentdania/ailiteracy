// Integration tests run against TEST_DATABASE_URL and are skipped without it.
// They must never touch a real database, so DATABASE_URL is replaced here.
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.INTEGRATION_MODE = "mock";
process.env.REDIS_URL = "";
process.env.AUTH_SECRET ??= "test-secret-test-secret-test-secret-0000";
