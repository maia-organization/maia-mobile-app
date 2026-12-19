function buildWorkoutSteps(minutes) {
  const seconds = Math.max(180, Math.round(minutes * 60));
  const warmup = Math.min(300, Math.floor(seconds / 5));
  return [
    { kind: 'warmup', title: 'Échauffement', target_duration: warmup },
    { kind: 'effort', title: 'Effort', target_duration: seconds - warmup * 2 },
    { kind: 'recovery', title: 'Récupération', target_duration: warmup }
  ];
}

// Only an ordered prefix can be reported; the final reported step may be unfinished.
function validStepResults(steps, results, metrics) {
  if (!Array.isArray(results) || results.length > steps.length) return false;
  if (!results.length) return true;
  let duration = 0;
  let distance = 0;
  for (const [index, result] of results.entries()) {
    if (
      !result ||
      !Number.isInteger(result.duration) ||
      result.duration < 0 ||
      !Number.isFinite(result.distance) ||
      result.distance < 0 ||
      typeof result.completed !== 'boolean' ||
      (index < results.length - 1 && !result.completed)
    )
      return false;
    duration += result.duration;
    distance += result.distance;
  }
  return duration <= metrics.duration + 3 && distance <= metrics.distance + 0.05;
}

module.exports = { buildWorkoutSteps, validStepResults };
