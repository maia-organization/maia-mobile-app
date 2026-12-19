const DAY = 86400000;

function validRaceGoal(body, now = new Date()) {
  const date = body?.race_date;
  return (
    typeof body?.name === 'string' &&
    body.name.trim().length > 0 &&
    body.name.trim().length <= 128 &&
    Number.isFinite(body.distance) &&
    body.distance >= 1 &&
    body.distance <= 100 &&
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date &&
    date >= now.toISOString().slice(0, 10) &&
    Date.parse(date) <= now.getTime() + 730 * DAY &&
    (body.target_time == null ||
      (Number.isInteger(body.target_time) && body.target_time > 0 && body.target_time <= 86400)) &&
    Array.isArray(body.available_days) &&
    body.available_days.length > 0 &&
    body.available_days.length <= 7 &&
    new Set(body.available_days).size === body.available_days.length &&
    body.available_days.every((day) => Number.isInteger(day) && day >= 1 && day <= 7)
  );
}

function buildRacePlan(goal, history, now = new Date()) {
  const start = new Date(goal.createdAt).toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  const totalDays = Math.max(1, Math.round((Date.parse(goal.raceDate) - Date.parse(start)) / DAY));
  const elapsed = Math.max(0, Math.round((Date.parse(today) - Date.parse(start)) / DAY));
  const recent = history.filter((session) => {
    const age = now.getTime() - new Date(session.startTime).getTime();
    return age >= 0 && age <= 42 * DAY && session.distance > 0 && session.duration > 0;
  });
  const longest = recent.reduce((max, session) => Math.max(max, session.distance), 0);
  const baseline = Math.max(1, longest || Math.min(3, goal.distance / 2));
  const workouts = [];
  for (let offset = 0; offset <= totalDays; offset++) {
    const date = new Date(Date.parse(start) + offset * DAY);
    const day = date.getUTCDay() || 7;
    const iso = date.toISOString().slice(0, 10);
    if (iso >= goal.raceDate || !goal.availableDays.includes(day)) continue;
    const remaining = totalDays - offset;
    const stage =
      remaining <= 7 ? 'Allègement' : offset / totalDays < 0.3 ? 'Fondations' : 'Progression';
    // Conservative weekly progression; no claim that a short preparation guarantees readiness.
    const distance = Math.min(goal.distance, baseline * 1.05 ** Math.floor(offset / 7));
    workouts.push({
      date: iso,
      stage,
      distance: Math.round(distance * (remaining <= 7 ? 0.6 : 1) * 10) / 10
    });
  }
  const qualifying = recent.filter((session) => session.distance >= goal.distance * 0.8);
  const estimate =
    qualifying.length >= 3
      ? Math.round(
          (qualifying.reduce((sum, session) => sum + session.duration, 0) /
            qualifying.reduce((sum, session) => sum + session.distance, 0)) *
            goal.distance
        )
      : null;
  const completed = history.filter((session) => {
    const date = new Date(session.startTime).toISOString().slice(0, 10);
    return date >= start && date <= goal.raceDate && date <= today;
  });
  return {
    name: goal.name,
    distance: goal.distance,
    race_date: goal.raceDate,
    target_time: goal.targetTime,
    available_days: goal.availableDays,
    plan: {
      progress_percent: Math.min(100, Math.round((elapsed / totalDays) * 100)),
      completed_sessions: completed.length,
      planned_sessions: workouts.length,
      workouts,
      explanation:
        'Plan indicatif : progression douce selon tes jours disponibles, puis allègement la dernière semaine. Adapte les sorties à ton ressenti ; un délai court peut ne pas suffire pour préparer la distance.',
      estimate_seconds: estimate,
      estimate_explanation:
        estimate === null
          ? 'Estimation indisponible : trois sorties sur les 42 derniers jours couvrant au moins 80 % de la distance cible sont nécessaires.'
          : 'Estimation indicative calculée sur tes sorties récentes comparables ; le terrain, la météo et ton ressenti peuvent modifier le résultat.'
    }
  };
}
module.exports = { validRaceGoal, buildRacePlan };
