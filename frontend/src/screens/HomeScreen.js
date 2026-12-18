import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { adaptTodayWorkout, getTodayWorkout, startSession } from '../services/userApi';
import { colors, fonts, radius, spacing, type } from '../theme';

const maiaIcon = require('../../assets/maia-app-icon.png');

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

export function HomeScreen({ navigation, onLogout }) {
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

  const handleLogout = async () => {
    await onLogout();
    (navigation.getParent() || navigation).reset({
      index: 0,
      routes: [{ name: 'Welcome' }]
    });
  };

  const handleStartWorkout = async () => {
    if (isStarting) return;

    setIsStarting(true);
    try {
      const { session_id: sessionId } = await startSession();
      navigation.navigate('Session', { sessionId });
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
        <View style={styles.header}>
          <Image source={maiaIcon} style={styles.logo} />
          <Text style={styles.eyebrow}>ESPACE MAÏA</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.hero}>
            <Text style={styles.title}>Ta séance du jour.</Text>
            <Text style={styles.subtitle}>
              Une recommandation adaptée à ton niveau, ton objectif et ta phase de cycle.
            </Text>
          </View>

          {isLoadingWorkout ? (
            <View style={styles.todayCard}>
              <ActivityIndicator color={colors.figmaYellow} />
              <Text style={styles.loadingText}>Préparation de ta séance…</Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorCard}>
              <Text accessibilityLiveRegion="polite" style={styles.errorText}>
                {error}
              </Text>
              <BrandButton onPress={loadWorkout} variant="secondary">
                Réessayer
              </BrandButton>
            </View>
          ) : null}

          {workout ? (
            <View style={styles.todayCard}>
              <Text style={styles.cardEyebrow}>
                AUJOURD’HUI · {phaseLabels[workout.phase] || workout.phase}
              </Text>
              {workout.completed ? (
                <View
                  accessibilityLabel="Séance du jour terminée et ajoutée à ton historique"
                  accessible
                  style={styles.completedBanner}
                >
                  <Text style={styles.completedBadge}>✓ TERMINÉE</Text>
                  <Text style={styles.completedText}>
                    Bravo, ta séance du jour est ajoutée à ton historique.
                  </Text>
                </View>
              ) : null}
              <Text style={styles.cardTitle}>{workout.title}</Text>
              <View style={styles.workoutDetails}>
                <Text style={styles.detailText}>{workout.duration} minutes</Text>
                <Text style={styles.detailText}>
                  Intensité {intensityLabels[workout.intensity] || workout.intensity}
                </Text>
              </View>
              {workout.adaptation ? (
                <Text style={styles.adaptation}>{workout.adaptation}</Text>
              ) : null}
              {workout.encouragement ? (
                <Text accessibilityLiveRegion="polite" style={styles.encouragement}>
                  {workout.encouragement}
                </Text>
              ) : null}
              {!workout.completed ? (
                <View style={styles.adaptations}>
                  <Text style={styles.adaptationsTitle}>Adapter ma séance</Text>
                  <View style={styles.adaptationsRow}>
                    <BrandButton
                      disabled={isAdapting}
                      onPress={() => void handleAdaptWorkout({ intensity: 'low', type: 'run' })}
                      variant="ghost"
                    >
                      Alléger
                    </BrandButton>
                    <BrandButton
                      disabled={isAdapting}
                      onPress={() => void handleAdaptWorkout({ intensity: 'high', type: 'run' })}
                      variant="ghost"
                    >
                      Augmenter
                    </BrandButton>
                  </View>
                  <BrandButton
                    disabled={isAdapting}
                    onPress={() => void handleAdaptWorkout({ intensity: 'low', type: 'walk' })}
                    variant="ghost"
                  >
                    {isAdapting ? 'Adaptation…' : 'Passer à la marche'}
                  </BrandButton>
                </View>
              ) : null}
              <BrandButton
                disabled={isStarting}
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
          ) : null}
        </View>

        <View style={styles.actions}>
          <BrandButton onPress={() => navigation.navigate('Stats')} variant="ghost">
            Voir mes statistiques
          </BrandButton>
          <BrandButton onPress={() => navigation.navigate('Profile')} variant="ghost">
            Consulter mon profil
          </BrandButton>
          <BrandButton onPress={() => navigation.navigate('Cycle')} variant="ghost">
            Consulter mon cycle
          </BrandButton>
          <BrandButton onPress={() => navigation.navigate('Symptoms')} variant="ghost">
            Renseigner mes symptômes
          </BrandButton>
          <BrandButton onPress={() => navigation.navigate('ProfileSetup')} variant="ghost">
            Compléter mon profil
          </BrandButton>
          <BrandButton onPress={handleLogout} variant="ghost">
            Se déconnecter
          </BrandButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.ink,
    flex: 1
  },
  screen: {
    backgroundColor: colors.ink,
    flexGrow: 1,
    justifyContent: 'space-between',
    padding: spacing.xl
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md
  },
  logo: {
    borderRadius: radius.sm,
    height: 48,
    width: 48
  },
  eyebrow: {
    ...type.eyebrow,
    color: colors.figmaYellow
  },
  content: {
    gap: spacing.xl,
    paddingVertical: spacing.xl
  },
  hero: {
    gap: spacing.lg
  },
  title: {
    ...type.figmaTitle,
    color: colors.figmaText
  },
  subtitle: {
    ...type.figmaBody,
    color: colors.figmaText
  },
  todayCard: {
    backgroundColor: colors.ink,
    borderColor: colors.figmaBorder,
    borderWidth: 1,
    borderRadius: 16,
    gap: spacing.md,
    padding: spacing.lg
  },
  errorCard: {
    borderColor: colors.rose,
    borderRadius: radius.sm,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg
  },
  errorText: {
    color: colors.white,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21
  },
  loadingText: {
    color: colors.figmaText,
    fontFamily: fonts.strong,
    fontSize: 16,
    textAlign: 'center'
  },
  cardEyebrow: {
    ...type.eyebrow,
    color: colors.figmaYellow
  },
  completedBanner: {
    alignItems: 'flex-start',
    gap: spacing.xs
  },
  completedBadge: {
    ...type.eyebrow,
    backgroundColor: colors.ink,
    borderRadius: radius.round,
    color: colors.success,
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  completedText: {
    color: colors.figmaText,
    fontFamily: fonts.strong,
    fontSize: 15,
    lineHeight: 21
  },
  cardTitle: {
    color: colors.figmaText,
    fontFamily: fonts.mediumHeading,
    fontSize: 24,
    letterSpacing: 0,
    lineHeight: 27
  },
  workoutDetails: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  detailText: { color: colors.figmaText, fontFamily: fonts.strong, fontSize: 16, lineHeight: 22 },
  adaptation: { color: colors.figmaText, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  encouragement: {
    color: colors.figmaText,
    ...type.figmaBody
  },
  adaptations: { gap: spacing.sm },
  adaptationsRow: { flexDirection: 'row', gap: spacing.sm },
  adaptationsTitle: { color: colors.figmaText, fontFamily: fonts.strong, fontSize: 16 },
  actions: {
    gap: spacing.md
  }
});
