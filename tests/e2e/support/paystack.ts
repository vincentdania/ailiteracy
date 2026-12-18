/** Shared settings for the mock Paystack used by the browser tests. The app under test must use the same values. */
export const MOCK_PAYSTACK_PORT = Number(process.env.MOCK_PAYSTACK_PORT ?? 4010);
export const MOCK_PAYSTACK_URL = `http://127.0.0.1:${MOCK_PAYSTACK_PORT}`;
export const PAYSTACK_TEST_SECRET = process.env.PAYSTACK_SECRET_KEY ?? "sk_test_e2e_mock";
