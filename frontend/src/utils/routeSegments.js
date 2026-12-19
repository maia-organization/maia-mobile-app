export function routeSegments(coordinates = []) {
  const segments = [];
  for (const point of coordinates) {
    if (!segments.length || point.paused) segments.push([]);
    segments[segments.length - 1].push({ latitude: point.lat, longitude: point.lng });
  }
  return segments;
}
