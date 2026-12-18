import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { SessionMetric } from '../components/SessionMetric';
import { stopSession } from '../services/userApi';
import { colors, fonts, spacing, type } from '../theme';
import { describePace, formatDistance, formatDuration, formatPace } from '../utils/sessionFormat';

const EARTH_RADIUS_KM = 6371;

function distanceBetween(first, second) {
  const latitudeDelta = ((second.lat - first.lat) * Math.PI) / 180;
  const longitudeDelta = ((second.lng - first.lng) * Math.PI) / 180;
  const firstLatitude = (first.lat * Math.PI) / 180;
  const secondLatitude = (second.lat * Math.PI) / 180;
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(firstLatitude) * Math.cos(secondLatitude) * Math.sin(longitudeDelta / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(haversine));
}

// expo-location 19 cannot remove its listeners on web, so the location callback also
// ignores updates once tracking is paused or stopped.
function removeLocationSubscription(subscription) {
  try {
    subscription?.remove();
  } catch {
    // Web only: the listener stays registered and its updates are ignored.
  }
}

export function SessionScreen({ navigation, route }) {
  const coordinates = useRef([]);
  const isMounted = useRef(true);
  const lastCoordinate = useRef(null);
  const locationSubscription = useRef(null);
  const isPausedRef = useRef(false);
  const nextCoordinateStartsAfterPause = useRef(false);
  const [duration, setDuration] = useState(0);
  const [distance, setDistance] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [locationStatus, setLocationStatus] = useState('Connexion au GPS…');
  const averagePace = distance > 0 && duration > 0 ? duration / 60 / distance : 0;

  const stopLocationTracking = useCallback(() => {
    removeLocationSubscription(locationSubscription.current);
    locationSubscription.current = null;
  }, []);

  const startLocationTracking = useCallback(async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== 'granted') {
        if (isMounted.current) {
          setLocationStatus('GPS indisponible. Ta durée reste suivie.');
        }
        return;
      }

      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 5,
          timeInterval: 3000
        },
        (location) => {
          if (isPausedRef.current) return;

          const coordinate = {
            lat: location.coords.latitude,
            lng: location.coords.longitude,
            paused: nextCoordinateStartsAfterPause.current,
            timestamp: new Date(location.timestamp).toISOString()
          };
          const previousCoordinate = lastCoordinate.current;
          coordinates.current.push(coordinate);
          lastCoordinate.current = coordinate;
          nextCoordinateStartsAfterPause.current = false;

          if (previousCoordinate && !coordinate.paused) {
            setDistance((current) => current + distanceBetween(previousCoordinate, coordinate));
          }
          if (isMounted.current) setLocationStatus('GPS connecté');
        }
      );

      if (!isMounted.current || isPausedRef.current) {
        removeLocationSubscription(subscription);
        return;
      }

      stopLocationTracking();
      locationSubscription.current = subscription;
    } catch {
      if (isMounted.current) {
        setLocationStatus('GPS indisponible. Ta durée reste suivie.');
      }
    }
  }, [stopLocationTracking]);

  useEffect(() => {
    isMounted.current = true;
    const startTrackingTimer = setTimeout(() => {
      void startLocationTracking();
    }, 0);

    return () => {
      clearTimeout(startTrackingTimer);
      isMounted.current = false;
      stopLocationTracking();
    };
  }, [startLocationTracking, stopLocationTracking]);

  useEffect(() => {
    if (isPaused) return undefined;

    const timer = setInterval(() => setDuration((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, [isPaused]);

  const handlePause = () => {
    const nextPaused = !isPaused;
    isPausedRef.current = nextPaused;
    setIsPaused(nextPaused);

    if (nextPaused) {
      stopLocationTracking();
      setLocationStatus('Séance en pause');
    } else {
      nextCoordinateStartsAfterPause.current = true;
      setLocationStatus('Reconnexion au GPS…');
      void startLocationTracking();
    }
  };

  const handleStop = async () => {
    setIsStopping(true);
    isPausedRef.current = true;
    stopLocationTracking();

    try {
      const { session } = await stopSession(route.params.sessionId, coordinates.current);
      navigation.replace('SessionSummary', { session, sessionId: route.params.sessionId });
    } catch (error) {
      Alert.alert('Impossible d’enregistrer la séance', error.message);
      isPausedRef.current = isPaused;
      if (!isPaused) void startLocationTracking();
    } finally {
      setIsStopping(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen}>
        <View style={styles.distanceCard}>
          <Text style={styles.eyebrow}>{isPaused ? 'SÉANCE EN PAUSE' : 'SÉANCE EN COURS'}</Text>
          <Text accessibilityLabel={`Distance ${formatDistance(distance)}`} style={styles.distance}>
            {distance.toFixed(2)} <Text style={styles.distanceUnit}>km</Text>
          </Text>
          <Text style={styles.distanceLabel}>Distance</Text>
        </View>
        <View style={styles.content}>
          <View style={styles.metrics}>
            <SessionMetric
              label="Allure moyenne"
              value={formatPace(averagePace)}
              spokenValue={describePace(averagePace)}
            />
            <SessionMetric label="Durée" value={formatDuration(duration)} />
          </View>
          <Text accessibilityLiveRegion="polite" style={styles.locationStatus}>
            {locationStatus}
          </Text>
          <Text style={styles.title}>Cours à ton rythme.</Text>
          <Text style={styles.subtitle}>
            Écoute ton corps. Tes données sont enregistrées quand tu termines.
          </Text>
        </View>
        <View style={styles.actions}>
          <BrandButton disabled={isStopping} onPress={handlePause} variant="figmaPrimary">
            {isPaused ? 'Reprendre' : 'Mettre en pause'}
          </BrandButton>
          <BrandButton disabled={isStopping} onPress={() => void handleStop()} variant="ghost">
            {isStopping ? 'Enregistrement…' : 'Arrêter la séance'}
          </BrandButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { flexGrow: 1, gap: spacing.xl },
  eyebrow: { ...type.eyebrow, color: colors.ink },
  distanceCard: {
    backgroundColor: colors.figmaYellow,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    gap: spacing.sm
  },
  distance: {
    fontFamily: fonts.mediumHeading,
    color: colors.ink,
    fontSize: 66,
    lineHeight: 80,
    textAlign: 'center'
  },
  distanceLabel: { ...type.figmaBody, color: colors.ink },
  distanceUnit: { fontSize: 32, lineHeight: 40 },
  metrics: { flexDirection: 'row', gap: spacing.md },
  content: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl
  },
  actions: { gap: spacing.md, marginTop: 'auto', padding: spacing.xl },
  locationStatus: { ...type.figmaBody, color: colors.muted, marginBottom: spacing.xl },
  title: { ...type.figmaTitle, color: colors.figmaText },
  subtitle: { ...type.figmaBody, color: colors.figmaText }
});
