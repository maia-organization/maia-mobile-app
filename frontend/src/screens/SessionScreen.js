import { RouteMap } from '../components/RouteMap';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WorkoutSteps } from '../components/WorkoutSteps';
import { stepResults } from '../utils/workoutSteps';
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
  const steps = route.params.steps || [];
  const [boundaries, setBoundaries] = useState([]);
  const coordinates = useRef([]);
  const isMounted = useRef(true);
  const lastCoordinate = useRef(null);
  const locationSubscription = useRef(null);
  const isPausedRef = useRef(false);
  const nextCoordinateStartsAfterPause = useRef(false);
  const [duration, setDuration] = useState(0);
  const [distance, setDistance] = useState(0);
  const [routePoints, setRoutePoints] = useState([]);
  const [isPaused, setIsPaused] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [stopError, setStopError] = useState('');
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
          if (isPausedRef.current || !isMounted.current) return;

          const coordinate = {
            lat: location.coords.latitude,
            lng: location.coords.longitude,
            paused: nextCoordinateStartsAfterPause.current,
            timestamp: new Date(location.timestamp).toISOString()
          };
          const previousCoordinate = lastCoordinate.current;
          coordinates.current.push(coordinate);
          setRoutePoints([...coordinates.current]);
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
      isPausedRef.current = true;
      stopLocationTracking();
    };
  }, [startLocationTracking, stopLocationTracking]);

  useEffect(() => {
    if (isPaused || isStopping) return undefined;

    const timer = setInterval(() => setDuration((current) => current + 1), 1000);
    return () => clearInterval(timer);
  }, [isPaused, isStopping]);

  const currentIndex = Math.min(boundaries.length, Math.max(0, steps.length - 1));
  const currentStep = steps[currentIndex];
  const previousBoundary = boundaries[boundaries.length - 1] || { duration: 0, distance: 0 };
  useEffect(() => {
    if (!currentStep || isPaused || isStopping || currentIndex >= steps.length - 1) return;
    if (
      (currentStep.target_duration != null &&
        duration - previousBoundary.duration >= currentStep.target_duration) ||
      (currentStep.target_distance != null &&
        distance - previousBoundary.distance >= currentStep.target_distance)
    ) {
      const transition = setTimeout(
        () => setBoundaries((values) => [...values, { duration, distance }]),
        0
      );
      return () => clearTimeout(transition);
    }
  }, [
    currentStep,
    currentIndex,
    steps.length,
    duration,
    distance,
    previousBoundary.duration,
    previousBoundary.distance,
    isPaused,
    isStopping
  ]);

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
    setStopError('');
    setIsPaused(true);
    isPausedRef.current = true;
    stopLocationTracking();

    try {
      const { session } = await stopSession(
        route.params.sessionId,
        coordinates.current,
        steps.length ? stepResults(steps, boundaries, duration, distance) : undefined
      );
      navigation.replace('SessionSummary', { session, sessionId: route.params.sessionId });
    } catch (error) {
      setStopError(error.message);
    } finally {
      setIsStopping(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen}>
        <LinearGradient colors={[colors.figmaYellow, '#D8CE8F']} style={styles.distanceCard}>
          <Text style={styles.eyebrow}>{isPaused ? 'SÉANCE EN PAUSE' : 'SÉANCE EN COURS'}</Text>
          <Text accessibilityLabel={`Distance ${formatDistance(distance)}`} style={styles.distance}>
            {distance.toFixed(2)} <Text style={styles.distanceUnit}>km</Text>
          </Text>
          <Text style={styles.distanceLabel}>Distance</Text>
        </LinearGradient>
        <View style={styles.content}>
          <RouteMap coordinates={routePoints} />
          {!!route.params.workout && (
            <Text style={styles.locationStatus}>
              Objectif : {route.params.workout.duration} min · intensité{' '}
              {route.params.workout.intensity}
            </Text>
          )}
          <WorkoutSteps steps={steps} currentIndex={currentIndex} />
          {currentStep ? (
            <Text style={styles.locationStatus} accessibilityLiveRegion="polite">
              {currentStep.target_duration != null
                ? `${formatDuration(Math.max(0, currentStep.target_duration - (duration - previousBoundary.duration)))} restantes`
                : ''}
              {currentStep.target_distance != null
                ? `${formatDistance(Math.max(0, currentStep.target_distance - (distance - previousBoundary.distance)))} restants`
                : ''}
            </Text>
          ) : null}
          {currentIndex < steps.length - 1 ? (
            <BrandButton
              variant="ghost"
              disabled={isPaused || isStopping}
              onPress={() => setBoundaries((values) => [...values, { duration, distance }])}
            >
              Étape suivante
            </BrandButton>
          ) : null}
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
        </View>
        <View style={styles.actions}>
          {!!stopError && (
            <Text accessibilityLiveRegion="polite" style={styles.locationStatus}>
              {stopError}
            </Text>
          )}
          <Pressable
            accessibilityLabel={isPaused ? 'Reprendre' : 'Mettre en pause'}
            accessibilityRole="button"
            accessibilityState={{ disabled: isStopping || Boolean(stopError) }}
            disabled={isStopping || Boolean(stopError)}
            onPress={handlePause}
            style={({ pressed }) => [
              styles.playControl,
              (pressed || isStopping || Boolean(stopError)) && styles.controlPressed
            ]}
          >
            <Text style={styles.playIcon}>{isPaused ? '▶' : 'Ⅱ'}</Text>
          </Pressable>
          <Text style={styles.controlLabel}>{isPaused ? 'Reprendre' : 'Mettre en pause'}</Text>
          <BrandButton
            disabled={isStopping}
            onPress={() => void handleStop()}
            variant={isPaused ? 'figmaPrimary' : 'ghost'}
          >
            {isStopping ? 'Arrêt…' : stopError ? 'Réessayer l’arrêt' : 'Arrêter la séance'}
          </BrandButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { flexGrow: 1, gap: spacing.xxl },
  eyebrow: { ...type.eyebrow, color: colors.ink },
  distanceCard: {
    backgroundColor: colors.figmaYellow,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: 54,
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
  metrics: {
    flexDirection: 'row',
    gap: spacing.md,
    borderBottomWidth: 1,
    borderColor: colors.figmaBorder,
    paddingBottom: spacing.lg
  },
  content: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl
  },
  actions: { gap: spacing.md, marginTop: 'auto', padding: spacing.xl },
  locationStatus: { ...type.figmaBody, color: colors.muted },
  playControl: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.figmaYellow,
    borderRadius: 44,
    width: 88,
    height: 88
  },
  playIcon: { color: colors.ink, fontSize: 36, fontWeight: '700' },
  controlLabel: {
    ...type.body,
    color: colors.figmaText,
    textAlign: 'center',
    marginBottom: spacing.md
  },
  controlPressed: { opacity: 0.6 }
});
