export const VALID_DURATIONS = [
  '12h',
  '24h',
  '3d',
  '7d',
  '15d',
  '30d',
  '3m',
  '6m',
  '1y',
  'permanent',
];

export const isValidDuration = (duration) =>
  typeof duration === 'string' && VALID_DURATIONS.includes(duration);

export const calculateExpiryDate = (duration) => {
  if (!isValidDuration(duration) || duration === 'permanent') return null;

  const date = new Date();
  const match = /^(\d+)([hdmy])$/.exec(duration);
  if (!match) return null;

  const value = Number(match[1]);
  const unit = match[2];

  if (!Number.isInteger(value) || value <= 0) return null;

  switch (unit) {
    case 'h':
      date.setHours(date.getHours() + value);
      break;
    case 'd':
      date.setDate(date.getDate() + value);
      break;
    case 'm':
      date.setMonth(date.getMonth() + value);
      break;
    case 'y':
      date.setFullYear(date.getFullYear() + value);
      break;
    default:
      return null;
  }

  return date.toISOString();
};
