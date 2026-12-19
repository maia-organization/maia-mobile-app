import { WorkoutSteps } from '../components/WorkoutSteps';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { SessionMetric } from '../components/SessionMetric';
import { completeSession } from '../services/userApi';
import { colors, fonts, spacing, type } from '../theme';
import { getPostSessionEncouragement } from '../utils/encouragement';
import { describePace, formatDistance, formatDuration, formatPace } from '../utils/sessionFormat';

export function SessionSummaryScreen({ navigation, route }) {
  const { session, sessionId } = route.params;
  const [isCompleting, setIsCompleting] = useState(false);

  const handleComplete = async () => {
    setIsCompleting(true);
    try {
      await completeSession(sessionId);
      navigation.replace('PublishRun', { session, sessionId });
    } catch (error) {
      Alert.alert('Impossible de valider la séance', error.message);
    } finally {
      setIsCompleting(false);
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
          <Text style={styles.subtitle}>Vérifie ton récapitulatif puis valide ta séance.</Text>
        </View>
        <BrandButton
          disabled={isCompleting}
          onPress={() => void handleComplete()}
          variant="figmaPrimary"
        >
          {isCompleting ? 'Validation…' : 'Valider ma séance'}
        </BrandButton>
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
  encouragement: {
    color: colors.figmaYellow,
    fontFamily: fonts.strong,
    fontSize: 14,
    lineHeight: 22
  }
});
