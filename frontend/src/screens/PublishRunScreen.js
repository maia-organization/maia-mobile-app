import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { SessionMetric } from '../components/SessionMetric';
import { createCommunityPost } from '../services/userApi';
import { colors, spacing, type } from '../theme';
import { describePace, formatDistance, formatDuration, formatPace } from '../utils/sessionFormat';

export function PublishRunScreen({ navigation, route }) {
  const { session, sessionId } = route.params;
  const [message, setMessage] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [error, setError] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const continueToFeedback = () => navigation.replace('Feedback', { sessionId });
  const publish = async () => {
    setError('');
    setIsPublishing(true);
    try {
      await createCommunityPost({ message, session_id: sessionId, visibility });
      navigation.replace('MainTabs', { screen: 'Community' });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsPublishing(false);
    }
  };
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Partager ma course</Text>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Une belle sortie à célébrer.</Text>
          <View style={styles.metrics}>
            <SessionMetric label="Distance" value={formatDistance(session.distance)} />
            <SessionMetric label="Durée" value={formatDuration(session.duration)} />
          </View>
          <SessionMetric
            label="Allure moyenne"
            value={formatPace(session.average_pace)}
            spokenValue={describePace(session.average_pace)}
          />
        </View>
        <Text style={styles.label}>Ton ressenti</Text>
        <TextInput
          accessibilityLabel="Mon ressenti"
          maxLength={500}
          multiline
          onChangeText={setMessage}
          placeholder="Un mot pour la communauté ?"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={message}
        />
        <Text style={styles.label}>Visibilité</Text>
        <View style={styles.visibility}>
          <BrandButton
            compact
            onPress={() => setVisibility('public')}
            variant={visibility === 'public' ? 'figmaPrimary' : 'ghost'}
          >
            Publique
          </BrandButton>
          <BrandButton
            compact
            onPress={() => setVisibility('private')}
            variant={visibility === 'private' ? 'figmaPrimary' : 'ghost'}
          >
            Privée
          </BrandButton>
        </View>
        {!!error && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        )}
        <BrandButton disabled={isPublishing} onPress={() => void publish()} variant="figmaPrimary">
          {isPublishing ? 'Publication…' : 'Publier ma course'}
        </BrandButton>
        <BrandButton disabled={isPublishing} onPress={continueToFeedback} variant="ghost">
          Plus tard
        </BrandButton>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.lg, padding: spacing.xl },
  title: { ...type.figmaTitle, color: colors.figmaText },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderTopColor: colors.figmaYellow,
    borderColor: colors.figmaBorder,
    padding: spacing.xl,
    gap: spacing.md
  },
  cardTitle: { ...type.figmaTitle, color: colors.figmaText, fontSize: 24, lineHeight: 30 },
  metrics: { flexDirection: 'row', gap: spacing.md },
  label: { ...type.figmaBody, color: colors.figmaText },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderRadius: 16,
    borderWidth: 1,
    color: colors.white,
    ...type.figmaBody,
    minHeight: 120,
    padding: spacing.md,
    textAlignVertical: 'top'
  },
  visibility: { flexDirection: 'row', gap: spacing.md },
  error: { ...type.body, color: colors.roseLight }
});
