import MapView, { Marker, Polyline } from 'react-native-maps';
import { Text, View } from 'react-native';
import { routeSegments } from '../utils/routeSegments';
import { colors } from '../theme';
export function RouteMap({ coordinates = [] }) {
  const segments = routeSegments(coordinates);
  const points = segments.flat();
  if (!points.length)
    return (
      <Text style={{ color: colors.figmaText }}>
        GPS indisponible : aucun trajet enregistré. La durée reste disponible.
      </Text>
    );
  const latitudes = points.map((p) => p.latitude);
  const longitudes = points.map((p) => p.longitude);
  const minLat = Math.min(...latitudes),
    maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes),
    maxLng = Math.max(...longitudes);
  return (
    <View
      accessibilityLabel="Carte du trajet GPS"
      style={{ height: 240, borderRadius: 16, overflow: 'hidden' }}
    >
      <MapView
        style={{ flex: 1 }}
        region={{
          latitude: (minLat + maxLat) / 2,
          longitude: (minLng + maxLng) / 2,
          latitudeDelta: Math.max(0.005, (maxLat - minLat) * 1.3),
          longitudeDelta: Math.max(0.005, (maxLng - minLng) * 1.3)
        }}
      >
        {segments
          .filter((segment) => segment.length > 1)
          .map((segment, index) => (
            <Polyline key={index} coordinates={segment} strokeColor={colors.rose} strokeWidth={4} />
          ))}
        <Marker coordinate={points[points.length - 1]} title="Dernière position" />
      </MapView>
    </View>
  );
}
