import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View, Switch } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostPhotosEditor } from '../components/PostPhotosEditor';
import { BrandButton } from '../components/BrandButton';
import { SessionMetric } from '../components/SessionMetric';
import { createCommunityPost } from '../services/userApi';
import { colors, fonts, spacing, type } from '../theme';
import { describePace, formatDistance, formatDuration, formatPace } from '../utils/sessionFormat';

export function PublishRunScreen({ navigation, route }) {
  const { session, sessionId } = route.params;
  const [includeRoute, setIncludeRoute] = useState(false);
  const [message, setMessage] = useState('');
  const [photos, setPhotos] = useState([]);
  const [photosBusy, setPhotosBusy] = useState(false);
  const [visibility, setVisibility] = useState('public');
  const [error, setError] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const continueToFeedback = () => navigation.replace('Feedback', { sessionId });
  const publish = async () => {
    setError('');
    setIsPublishing(true);
    try {
      await createCommunityPost({
        message,
        include_route: includeRoute,
        session_id: sessionId,
        visibility,
        ...(photos.length ? { photos: photos.map((photo) => photo.base64) } : {})
      });
      navigation.replace('Feedback', { sessionId, returnToCommunity: true });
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
        <LinearGradient colors={['#302522', colors.surface, colors.ink]} style={styles.card}>
          <View style={styles.cardHeading}>
            <View style={styles.dot} />
            <Text style={styles.cardTitle}>Séance terminée</Text>
          </View>
          <Text
            accessibilityLabel={`Distance ${formatDistance(session.distance)}`}
            style={styles.distance}
          >
            {session.distance.toFixed(2)} <Text style={styles.distanceUnit}>km</Text>
          </Text>
          <Text style={styles.distanceLabel}>Distance</Text>
          <View style={styles.metrics}>
            <SessionMetric label="Durée" value={formatDuration(session.duration)} />
            <SessionMetric
              label="Allure moyenne"
              value={formatPace(session.average_pace)}
              spokenValue={describePace(session.average_pace)}
            />
          </View>
        </LinearGradient>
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
        <PostPhotosEditor
          photos={photos}
          onChange={setPhotos}
          busy={photosBusy}
          onBusyChange={setPhotosBusy}
          disabled={isPublishing}
        />
        <Text style={styles.label}>Inclure mon tracé GPS (même visibilité que la publication)</Text>
        <Switch
          accessibilityLabel="Inclure mon tracé GPS"
          value={includeRoute}
          onValueChange={setIncludeRoute}
          disabled={isPublishing}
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
        <BrandButton
          disabled={isPublishing || photosBusy}
          onPress={() => void publish()}
          variant="figmaPrimary"
        >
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
  screen: { flexGrow: 1, gap: spacing.lg, padding: spacing.xl },
  title: { ...type.figmaTitle, color: colors.figmaText },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    padding: spacing.xl,
    gap: spacing.xs
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.rose },
  cardTitle: { ...type.body, fontFamily: fonts.strong, color: colors.roseLight },
  distance: {
    color: colors.figmaYellow,
    fontFamily: fonts.mediumHeading,
    fontSize: 50,
    lineHeight: 60
  },
  distanceUnit: { fontSize: 24, lineHeight: 30 },
  distanceLabel: { ...type.body, color: colors.muted },
  metrics: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    borderTopColor: colors.figmaBorder,
    borderTopWidth: 1
  },
  label: { ...type.figmaBody, color: colors.figmaText },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderRadius: 16,
    borderWidth: 1,
    color: colors.white,
    ...type.figmaBody,
    minHeight: 100,
    padding: spacing.md,
    textAlignVertical: 'top'
  },
  visibility: { flexDirection: 'row', gap: spacing.md },
  error: { ...type.body, color: colors.roseLight }
});
