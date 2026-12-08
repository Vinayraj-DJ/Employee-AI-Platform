
// Employee API cache
// Stores API responses temporarily in memory.

const cache = new Map();

// Cache duration: 30 seconds
const CACHE_DURATION = 30 * 1000;

// Get data from cache
export const getCachedEmployees = (key) => {
  const cachedItem = cache.get(key);

  if (!cachedItem) {
    return null;
  }

  // Check whether cached data has expired
  if (Date.now() > cachedItem.expiry) {
    cache.delete(key);
    return null;
  }

  return cachedItem.data;
};

// Save data in cache
export const setCachedEmployees = (key, data) => {
  cache.set(key, {
    data,
    expiry: Date.now() + CACHE_DURATION,
  });
};

// Clear cache when employee data changes
export const clearEmployeeCache = () => {
  cache.clear();
};
