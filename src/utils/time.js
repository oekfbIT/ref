// Match clock timestamps represent absolute instants, regardless of device timezone.
export const getElapsedTime = (startTime) => {
    if (typeof startTime !== 'string' || !startTime.trim()) return 0;

    const timestamp = startTime.trim();
    // Older timezone-less API values are interpreted as UTC, never device-local time.
    const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)
        ? timestamp
        : `${timestamp}Z`;
    const start = Date.parse(normalized);
    if (!Number.isFinite(start)) return 0;

    return Math.max(0, Math.floor((Date.now() - start) / 1000));
};
