import meta from './data/meta.json';

/**
 * The demo stands still on the day its data was recorded. Otherwise "today" would drift away from
 * the attendance, bills and events in it, and every screen would slowly empty.
 */
export const now = () => new Date(meta.recordedAt);
