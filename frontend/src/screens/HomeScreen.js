import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { adaptTodayWorkout, getTodayWorkout } from '../services/userApi';
import { colors, fonts, radius, spacing, type } from '../theme';

const runnerPhoto = require('../../assets/figma/login-background.jpg');

const adaptations = [
  { label: 'Alléger', intensity: 'low', type: 'run' },
  { label: 'Augmenter', intensity: 'high', type: 'run' },
  { label: 'Passer à la marche', intensity: 'low', type: 'walk' }
];

const intensityLabels = {
  high: 'Élevée',
  low: 'Douce',
  moderate: 'Modérée',
  progressive: 'Progressive'
};

const phaseLabels = {
  follicular: 'Phase folliculaire',
  luteal: 'Phase lutéale',
  menstrual: 'Phase menstruelle',
  ovulatory: 'Phase ovulatoire'
};

export function HomeScreen({ navigation }) {
  const [error, setError] = useState('');
  const [isLoadingWorkout, setIsLoadingWorkout] = useState(true);
  const [isAdapting, setIsAdapting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [workout, setWorkout] = useState(null);

  const loadWorkout = useCallback(() => {
    let isActive = true;
    setError('');
    setIsLoadingWorkout(true);

    getTodayWorkout()
      .then((nextWorkout) => {
        if (isActive) setWorkout(nextWorkout);
      })
      .catch((nextError) => {
        if (isActive) setError(nextError.message);
      })
      .finally(() => {
        if (isActive) setIsLoadingWorkout(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  useFocusEffect(loadWorkout);

  const handleStartWorkout = async () => {
    if (isStarting) return;

    setIsStarting(true);
    try {
      navigation.navigate('PreSession', { workout });
    } catch (nextError) {
      Alert.alert('Impossible de démarrer la séance', nextError.message);
    } finally {
      setIsStarting(false);
    }
  };

  const handleAdaptWorkout = async (adaptation) => {
    if (isAdapting || !workout) return;

    setError('');
    setIsAdapting(true);
    try {
      setWorkout(await adaptTodayWorkout(adaptation));
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsAdapting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image
            source={runnerPhoto}
            contentFit="cover"
            contentPosition={{ top: '12%', left: '50%' }}
            accessible={false}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(15,15,15,0.12)', 'rgba(15,15,15,0.65)']}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
          <Pressable
            accessibilityLabel="Configurer mon profil"
            accessibilityRole="button"
            onPress={() => navigation.navigate('ProfileSetup')}
            style={styles.settings}
          >
            <Text style={styles.settingsIcon}>⚙︎</Text>
          </Pressable>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>Ta séance du jour</Text>
          {isLoadingWorkout ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.figmaYellow} />
              <Text style={styles.loadingText}>Préparation de ta séance…</Text>
            </View>
          ) : null}

          {!!error && (
            <View style={styles.errorCard}>
              <Text accessibilityLiveRegion="polite" style={styles.errorText}>
                {error}
              </Text>
              <BrandButton onPress={loadWorkout} variant="ghost">
                Réessayer
              </BrandButton>
            </View>
          )}

          {workout ? (
            <>
              <Text style={styles.workoutTitle}>{workout.title}</Text>
              {workout.completed ? (
                <View
                  accessibilityLabel="Séance du jour terminée et ajoutée à ton historique"
                  accessible
                  style={styles.completedBanner}
                >
                  <Text style={styles.completedBadge}>✓ Séance terminée</Text>
                  <Text style={styles.body}>
                    Bravo, ta séance du jour est ajoutée à ton historique.
                  </Text>
                </View>
              ) : null}
              <View style={styles.metrics}>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>{workout.duration} min</Text>
                  {!!workout.reference_pace && (
                    <Text style={styles.metricLabel}>
                      Repère personnel : {workout.reference_pace.toFixed(1)} min/km
                    </Text>
                  )}
                  <Text style={styles.metricLabel}>Durée</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>
                    {intensityLabels[workout.intensity] || workout.intensity}
                  </Text>
                  <Text style={styles.metricLabel}>Intensité</Text>
                </View>
              </View>
              <View style={styles.phase}>
                <View style={styles.phaseDot} />
                <View style={styles.phaseContent}>
                  <Text style={styles.phaseLabel}>
                    {phaseLabels[workout.phase] || workout.phase}
                  </Text>
                  {workout.adaptation ? (
                    <Text style={styles.body}>{workout.adaptation}</Text>
                  ) : null}
                  {workout.encouragement ? (
                    <Text accessibilityLiveRegion="polite" style={styles.body}>
                      {workout.encouragement}
                    </Text>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => navigation.navigate('Symptoms')}
                    style={styles.symptomsLink}
                  >
                    <Text style={styles.linkText}>Renseigner mes symptômes ›</Text>
                  </Pressable>
                </View>
              </View>
              {!workout.completed ? (
                <View style={styles.adaptations}>
                  <Text style={styles.sectionTitle}>Adapter ma séance</Text>
                  {adaptations.map(({ label, intensity, type: workoutType }) => {
                    const selected =
                      workout.intensity === intensity && workout.type === workoutType;
                    return (
                      <Pressable
                        key={label}
                        accessibilityLabel={label}
                        accessibilityRole="button"
                        accessibilityState={{
                          disabled: isAdapting || isStarting || isLoadingWorkout,
                          selected
                        }}
                        disabled={isAdapting || isStarting || isLoadingWorkout}
                        onPress={() => void handleAdaptWorkout({ intensity, type: workoutType })}
                        style={({ pressed }) => [
                          styles.adaptationRow,
                          selected && styles.adaptationSelected,
                          pressed && styles.pressed
                        ]}
                      >
                        <Text style={styles.adaptationLabel}>{label}</Text>
                        <View style={[styles.selector, selected && styles.selectorSelected]}>
                          {selected && <View style={styles.selectorDot} />}
                        </View>
                      </Pressable>
                    );
                  })}
                  {isAdapting && (
                    <Text accessibilityLiveRegion="polite" style={styles.body}>
                      Adaptation…
                    </Text>
                  )}
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>
      {workout && (
        <View style={styles.startAction}>
          <BrandButton
            disabled={isStarting || isAdapting || isLoadingWorkout}
            onPress={() => void handleStartWorkout()}
            variant="figmaPrimary"
          >
            {isStarting
              ? 'Démarrage…'
              : workout.completed
                ? 'Lancer une nouvelle séance'
                : 'Lancer ma séance'}
          </BrandButton>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { flexGrow: 1 },
  hero: { height: 172, overflow: 'hidden' },
  settings: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    backgroundColor: colors.ink,
    borderRadius: radius.round,
    width: 44,
    height: 44,
    justifyContent: 'center',
    margin: spacing.lg
  },
  settingsIcon: { color: colors.figmaYellow, fontSize: 24 },
  content: {
    backgroundColor: colors.ink,
    borderTopColor: colors.figmaBorder,
    borderTopWidth: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    flexGrow: 1,
    marginTop: -32,
    padding: spacing.xl,
    gap: spacing.md
  },
  title: { ...type.figmaTitle, color: colors.figmaText, textAlign: 'center' },
  workoutTitle: {
    ...type.subtitle,
    color: colors.figmaText,
    textAlign: 'center',
    marginTop: -spacing.sm
  },
  loading: { gap: spacing.md, paddingVertical: spacing.xl },
  loadingText: { ...type.body, color: colors.figmaText, textAlign: 'center' },
  errorCard: {
    borderColor: colors.rose,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md
  },
  errorText: { ...type.body, color: colors.roseLight },
  completedBanner: { gap: spacing.xs, paddingVertical: spacing.sm },
  completedBadge: { ...type.body, color: colors.success, fontFamily: fonts.strong },
  metrics: { flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.md },
  metric: { alignItems: 'center', flex: 1 },
  metricValue: {
    fontFamily: fonts.mediumHeading,
    fontSize: 24,
    lineHeight: 30,
    color: colors.figmaYellow
  },
  metricLabel: { ...type.body, color: colors.muted, fontSize: 12, lineHeight: 17 },
  phase: {
    flexDirection: 'row',
    gap: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.figmaBorder,
    paddingVertical: spacing.md
  },
  phaseDot: { backgroundColor: colors.rose, width: 8, height: 8, borderRadius: 4, marginTop: 7 },
  phaseContent: { flex: 1, gap: spacing.xs },
  phaseLabel: { ...type.body, fontFamily: fonts.strong, color: colors.roseLight },
  body: { ...type.body, color: colors.figmaText },
  symptomsLink: { minHeight: 44, justifyContent: 'center' },
  linkText: { ...type.body, color: colors.figmaYellow },
  adaptations: { gap: spacing.sm },
  sectionTitle: { ...type.subtitle, fontSize: 20, color: colors.figmaText },
  adaptationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 48
  },
  adaptationSelected: { borderColor: colors.figmaYellow },
  adaptationLabel: { ...type.body, flex: 1, color: colors.figmaText, fontFamily: fonts.strong },
  selector: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center'
  },
  selectorSelected: { borderColor: colors.figmaYellow },
  selectorDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.figmaYellow },
  startAction: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.ink
  },
  pressed: { opacity: 0.7 }
});
