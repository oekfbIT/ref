import { getElapsedTime } from './time';

describe('match clock', () => {
    beforeEach(() => jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-11-13T16:00:30Z')));
    afterEach(() => jest.restoreAllMocks());

    test.each([
        '2026-11-13T16:00:00Z',
        '2026-11-13T17:00:00+01:00',
        '2026-11-13T13:00:00-03:00',
        '2026-11-13T16:00:00',
    ])('measures the same instant: %s', timestamp => {
        expect(getElapsedTime(timestamp)).toBe(30);
    });

    test.each([null, '', 'invalid', '2026-11-13T16:01:00Z'])('never returns negative or invalid seconds: %s', timestamp => {
        expect(getElapsedTime(timestamp)).toBe(0);
    });
});
