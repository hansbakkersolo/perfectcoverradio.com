// GENERATED: copied from hansbakkersolo/apcr-integration packages/player-runtime at 4bc891b. Do not edit; copy it again instead.
const millisecondsInDay = 24 * 60 * 60 * 1000;
const broadcastClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Amsterdam',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3,
});

export function createSchedule(tracks) {
  let end = 0;
  const slots = tracks.map((track) => {
    const duration = Math.round(track.duration * 1000);
    if (!Number.isSafeInteger(duration) || duration <= 0 || !Number.isFinite(track.duration)) {
      throw new Error('Each track must have a positive, measurable duration.');
    }
    const start = end;
    end += duration;
    return { track, start, end };
  });
  const difference = end - millisecondsInDay;
  if (difference !== 0) {
    const adjustment = difference > 0 ? 'too long' : 'too short';
    throw new Error(`The playlist must be exactly 24 hours. It is ${Math.abs(difference) / 1000} seconds ${adjustment}.`);
  }

  return function getPosition(date) {
    const parts = Object.fromEntries(broadcastClock.formatToParts(date)
      .map(({ type, value }) => [type, Number(value)]));
    const elapsed = (parts.hour * 3600 + parts.minute * 60 + parts.second) * 1000 + parts.fractionalSecond;
    const slot = slots.find(({ end }) => elapsed < end);
    return { track: slot.track, offset: (elapsed - slot.start) / 1000, dayPosition: elapsed / 1000 };
  };
}
