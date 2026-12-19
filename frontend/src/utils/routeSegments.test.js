import { routeSegments } from './routeSegments';
it('starts a new segment on resume without joining across the pause', () => {
  expect(
    routeSegments([
      { lat: 1, lng: 2 },
      { lat: 3, lng: 4 },
      { lat: 5, lng: 6, paused: true },
      { lat: 7, lng: 8 }
    ])
  ).toEqual([
    [
      { latitude: 1, longitude: 2 },
      { latitude: 3, longitude: 4 }
    ],
    [
      { latitude: 5, longitude: 6 },
      { latitude: 7, longitude: 8 }
    ]
  ]);
  expect(routeSegments([])).toEqual([]);
});
