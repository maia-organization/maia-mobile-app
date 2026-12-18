import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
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
        <Text style={styles.eyebrow}>RÉCAPITULATIF</Text>
        <View style={styles.summary}>
          <Text style={styles.title}>Belle séance !</Text>
          <Text style={styles.subtitle}>
            Ta séance est enregistrée. Vérifie ton récapitulatif puis valide-la.
          </Text>
          <Text accessibilityLiveRegion="polite" style={styles.encouragement}>
            {getPostSessionEncouragement(session)}
          </Text>
          <View style={styles.metrics}>
            <SessionMetric label="Distance" value={formatDistance(session.distance)} />
            <SessionMetric label="Durée" value={formatDuration(session.duration)} />
          </View>
          <SessionMetric
            label="Allure moyenne"
            spokenValue={describePace(session.average_pace)}
            value={formatPace(session.average_pace)}
          />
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
  screen: { flexGrow: 1, gap: spacing.xl, justifyContent: 'space-between', padding: spacing.xl },
  eyebrow: { ...type.eyebrow, color: colors.figmaYellow },
  summary: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    gap: spacing.md,
    padding: spacing.xl
  },
  metrics: { flexDirection: 'row', gap: spacing.md },
  title: { ...type.figmaTitle, color: colors.figmaText },
  subtitle: { ...type.figmaBody, color: colors.figmaText },
  encouragement: {
    color: colors.figmaYellow,
    fontFamily: fonts.strong,
    fontSize: 14,
    lineHeight: 22
  }
});
