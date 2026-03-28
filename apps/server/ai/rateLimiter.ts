let lastCallAt = 0;
const MIN_INTERVAL_MS = 15_000; // the model I'm using allows 4 calls per minute

export async function enforceRateLimit() {
  const now = Date.now();
  const diff = now - lastCallAt;

  if (diff < MIN_INTERVAL_MS) {
    const waitTime = MIN_INTERVAL_MS - diff;
    await new Promise((resolve) => setTimeout(resolve, waitTime));
  }

  lastCallAt = Date.now();
}
