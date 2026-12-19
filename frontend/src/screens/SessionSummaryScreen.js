import { SessionRoute } from '../components/SessionRoute';
import { WorkoutSteps } from '../components/WorkoutSteps';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { SessionMetric } from '../components/SessionMetric';
import { completeSession, discardSession } from '../services/userApi';
import { colors, fonts, spacing, type } from '../theme';
import { getPostSessionEncouragement } from '../utils/encouragement';
import { describePace, formatDistance, formatDuration, formatPace } from '../utils/sessionFormat';

export function SessionSummaryScreen({ navigation, route }) {
  const { session, sessionId } = route.params;
  const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
  const [decision, setDecision] = useState(null);
  const [error, setError] = useState('');
  const submitting = useRef(false);

  const handleDecision = async (discard) => {
    if (submitting.current) return;
    submitting.current = true;
    setDecision(discard ? 'discard' : 'save');
    setError('');
    try {
      if (discard) {
        await discardSession(sessionId);
        navigation.popToTop();
      } else {
        const { session: savedSession } = await completeSession(sessionId);
        navigation.replace('PublishRun', { session: savedSession, sessionId });
      }
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      submitting.current = false;
      setDecision(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={[colors.figmaYellow, '#D8CE8F']} style={styles.distanceCard}>
          <Text style={styles.eyebrow}>Séance terminée</Text>
          <Text
            accessibilityLabel={`Distance ${formatDistance(session.distance)}`}
            style={styles.distance}
          >
            {session.distance.toFixed(2)} <Text style={styles.distanceUnit}>km</Text>
          </Text>
          <Text style={styles.distanceLabel}>Distance parcourue</Text>
        </LinearGradient>
        <View style={styles.summary}>
          <Text style={styles.title}>Belle séance !</Text>
          <SessionRoute sessionId={sessionId} />
          <Text accessibilityLiveRegion="polite" style={styles.encouragement}>
            {getPostSessionEncouragement(session)}
          </Text>
          <View style={styles.metrics}>
            <SessionMetric label="Durée" value={formatDuration(session.duration)} />
            <SessionMetric
              label="Allure moyenne"
              spokenValue={describePace(session.average_pace)}
              value={formatPace(session.average_pace)}
            />
          </View>
          <WorkoutSteps steps={session.steps} results={session.step_results} />
          <Text style={styles.subtitle}>
            Souhaites-tu conserver cette séance dans ton historique ?
          </Text>
        </View>
        {!!error && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        )}
        {isConfirmingDiscard ? (
          <View style={styles.actions}>
            <Text style={styles.subtitle}>
              Abandonner cette séance ? Elle sera supprimée de ton suivi et de tes objectifs.
            </Text>
            <BrandButton
              disabled={Boolean(decision)}
              onPress={() => void handleDecision(true)}
              variant="figmaPrimary"
            >
              {decision === 'discard' ? 'Abandon…' : 'Confirmer l’abandon'}
            </BrandButton>
            <BrandButton
              disabled={Boolean(decision)}
              onPress={() => {
                setIsConfirmingDiscard(false);
                setError('');
              }}
              variant="ghost"
            >
              Annuler
            </BrandButton>
          </View>
        ) : (
          <View style={styles.actions}>
            <BrandButton
              disabled={Boolean(decision)}
              onPress={() => void handleDecision(false)}
              variant="figmaPrimary"
            >
              {decision === 'save' ? 'Enregistrement…' : 'Enregistrer ma séance'}
            </BrandButton>
            <BrandButton
              disabled={Boolean(decision)}
              onPress={() => {
                setError('');
                setIsConfirmingDiscard(true);
              }}
              variant="ghost"
            >
              Abandonner la séance
            </BrandButton>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { flexGrow: 1, gap: spacing.xl, padding: spacing.xl },
  eyebrow: { ...type.subtitle, color: colors.ink },
  distanceCard: {
    borderRadius: 28,
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl
  },
  distance: {
    fontFamily: fonts.mediumHeading,
    color: colors.ink,
    fontSize: 64,
    lineHeight: 76,
    textAlign: 'center'
  },
  distanceUnit: { fontSize: 30, lineHeight: 38 },
  distanceLabel: { ...type.body, color: colors.ink },
  summary: { gap: spacing.md, flexGrow: 1 },
  metrics: {
    flexDirection: 'row',
    gap: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.figmaBorder,
    paddingVertical: spacing.md
  },
  title: { ...type.figmaTitle, color: colors.figmaText },
  subtitle: { ...type.figmaBody, color: colors.figmaText },
  actions: { gap: spacing.sm },
  error: { ...type.figmaBody, color: colors.roseLight },
  encouragement: {
    color: colors.figmaYellow,
    fontFamily: fonts.strong,
    fontSize: 14,
    lineHeight: 22
  }
});
