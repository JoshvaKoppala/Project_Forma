const EXERCISES_API_URL = 'https://oss.exercisedb.dev/api/v1/exercises';
const PAGE_SIZE = 12;

export async function fetchExercises({ search = '', cursor } = {}) {
  const params = [`limit=${PAGE_SIZE}`];
  const trimmedSearch = search.trim();

  if (trimmedSearch) {
    params.push(`name=${encodeURIComponent(trimmedSearch)}`);
  }
  if (cursor) {
    params.push(`after=${encodeURIComponent(cursor)}`);
  }

  const response = await fetch(`${EXERCISES_API_URL}?${params.join('&')}`, {
    headers: { Accept: 'application/json' },
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Exercise library returned an invalid response.');
  }

  if (!response.ok) {
    throw new Error(
      payload?.error?.message || `Exercise library request failed (${response.status}).`,
    );
  }

  if (
    payload?.success !== true
    || !Array.isArray(payload.data)
    || !payload.meta
    || typeof payload.meta.total !== 'number'
    || typeof payload.meta.hasNextPage !== 'boolean'
    || (payload.meta.hasNextPage && typeof payload.meta.nextCursor !== 'string')
  ) {
    throw new Error('Exercise library returned an unexpected response.');
  }

  return { exercises: payload.data, meta: payload.meta };
}
