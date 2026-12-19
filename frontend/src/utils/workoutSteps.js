// Boundaries contain cumulative active time and distance, excluding pauses.
export function stepResults(steps, boundaries, duration, distance) {
  return steps.slice(0, Math.min(steps.length, boundaries.length + 1)).map((step, index) => {
    const previous = boundaries[index - 1] || { duration: 0, distance: 0 };
    const end = boundaries[index] || { duration, distance };
    const elapsed = Math.max(0, end.duration - previous.duration);
    const travelled = Math.max(0, end.distance - previous.distance);
    return {
      duration: elapsed,
      distance: travelled,
      completed:
        Boolean(boundaries[index]) ||
        (step.target_duration != null && elapsed >= step.target_duration) ||
        (step.target_distance != null && travelled >= step.target_distance)
    };
  });
}
