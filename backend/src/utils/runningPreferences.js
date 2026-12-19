function isValidRunningPreferences(value) {
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Array.isArray(value.days) &&
    value.days.length >= 1 &&
    value.days.length <= 7 &&
    new Set(value.days).size === value.days.length &&
    value.days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6) &&
    Number.isInteger(value.frequency) &&
    value.frequency >= 1 &&
    value.frequency <= value.days.length &&
    Number.isInteger(value.duration) &&
    value.duration >= 10 &&
    value.duration <= 180 &&
    ['five_k', 'ten_k'].every(
      (key) =>
        value[key] === undefined ||
        value[key] === null ||
        (Number.isInteger(value[key]) && value[key] >= 300 && value[key] <= 18000)
    )
  );
}
function normalizePreferences(value) {
  return {
    days: value.days,
    frequency: value.frequency,
    duration: value.duration,
    five_k: value.five_k ?? null,
    ten_k: value.ten_k ?? null
  };
}
function programFor(preferences, from = new Date()) {
  const result = [];
  const start = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  for (let offset = 0; offset < 7 && result.length < preferences.frequency; offset++) {
    const date = new Date(start.getTime() + offset * 86400000);
    if (preferences.days.includes(date.getUTCDay())) result.push(date.toISOString().slice(0, 10));
  }
  return result;
}
module.exports = { isValidRunningPreferences, normalizePreferences, programFor };
