import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackButton } from './BackButton';
import { PostPhotosEditor } from './PostPhotosEditor';
import { BrandButton } from './BrandButton';
import { createCommunityPost, getSessionHistory } from '../services/userApi';
import { colors, fonts, radius, spacing, type } from '../theme';
import { formatDistance, formatDuration } from '../utils/sessionFormat';

export function CommunityComposer({ posts, onClose, onPublished }) {
  const [message, setMessage] = useState('');
  const [photos, setPhotos] = useState([]);
  const [photosBusy, setPhotosBusy] = useState(false);
  const [visibility, setVisibility] = useState('public');
  const [sessionId, setSessionId] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [showSessions, setShowSessions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!showSessions) return undefined;
    let active = true;
    getSessionHistory()
      .then(({ sessions: history }) => {
        if (active) setSessions(history.filter((session) => session.status === 'completed'));
      })
      .catch((nextError) => {
        if (active) setHistoryError(nextError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showSessions, retry]);

  const availableSessions = sessions.filter(
    (session) => !posts.some((post) => post.session_id === session.id)
  );

  const toggleSessions = () => {
    if (!showSessions) {
      setIsLoading(true);
      setHistoryError('');
    }
    setShowSessions(!showSessions);
  };

  const publish = async () => {
    setIsPublishing(true);
    setError('');
    try {
      await createCommunityPost({
        message: message.trim(),
        session_id: sessionId,
        visibility,
        ...(photos.length ? { photos: photos.map((photo) => photo.base64) } : {})
      });
      await onPublished();
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <View style={styles.content}>
      <BackButton onPress={onClose} disabled={isPublishing} />
      <Text style={styles.title}>Nouvelle publication</Text>
      <TextInput
        accessibilityLabel="Message de la publication"
        placeholder="Partage un moment, un ressenti…"
        placeholderTextColor={colors.muted}
        maxLength={500}
        multiline
        value={message}
        onChangeText={setMessage}
        editable={!isPublishing}
        style={styles.input}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showSessions }}
        disabled={isPublishing}
        onPress={toggleSessions}
        style={styles.optionRow}
      >
        <Text style={styles.label}>
          {sessionId ? 'Séance associée' : 'Associer une séance (facultatif)'}
        </Text>
        <Text style={styles.link}>{showSessions ? '−' : '+'}</Text>
      </Pressable>
      {showSessions && (
        <View style={styles.options}>
          {isLoading ? <ActivityIndicator color={colors.figmaYellow} /> : null}
          {historyError ? (
            <>
              <Text style={styles.error}>{historyError}</Text>
              <BrandButton
                variant="ghost"
                onPress={() => {
                  setIsLoading(true);
                  setHistoryError('');
                  setRetry((value) => value + 1);
                }}
              >
                Réessayer
              </BrandButton>
            </>
          ) : null}
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: sessionId === null }}
            disabled={isPublishing}
            onPress={() => setSessionId(null)}
            style={[styles.session, sessionId === null && styles.selected]}
          >
            <Text style={styles.label}>Aucune séance</Text>
          </Pressable>
          {availableSessions.map((session) => (
            <Pressable
              key={session.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: sessionId === session.id }}
              disabled={isPublishing}
              onPress={() => setSessionId(session.id)}
              style={[styles.session, sessionId === session.id && styles.selected]}
            >
              <Text style={styles.label}>
                {new Date(session.start_time).toLocaleDateString('fr-FR')}
              </Text>
              <Text style={styles.muted}>
                {formatDistance(session.distance ?? 0)} · {formatDuration(session.duration ?? 0)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <PostPhotosEditor
        photos={photos}
        onChange={setPhotos}
        busy={photosBusy}
        onBusyChange={setPhotosBusy}
        disabled={isPublishing}
      />
      <Text style={styles.label}>Visibilité</Text>
      <View style={styles.visibility}>
        {['public', 'private'].map((value) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ selected: visibility === value }}
            disabled={isPublishing}
            onPress={() => setVisibility(value)}
            style={[styles.choice, visibility === value && styles.choiceSelected]}
          >
            <Text style={[styles.label, visibility === value && styles.choiceTextSelected]}>
              {value === 'public' ? 'Publique' : 'Privée'}
            </Text>
          </Pressable>
        ))}
      </View>
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
      <BrandButton
        disabled={isPublishing || photosBusy || (!message.trim() && !sessionId)}
        onPress={() => void publish()}
      >
        {isPublishing ? 'Publication…' : 'Publier'}
      </BrandButton>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  title: { ...type.title, color: colors.figmaText },
  input: {
    ...type.body,
    color: colors.figmaText,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    minHeight: 140,
    padding: spacing.md,
    textAlignVertical: 'top'
  },
  label: { ...type.body, color: colors.figmaText, fontFamily: fonts.strong },
  muted: { ...type.body, color: colors.muted },
  link: { fontSize: 24, color: colors.figmaYellow },
  optionRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm
  },
  options: { gap: spacing.sm },
  session: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    borderRadius: radius.md,
    gap: spacing.xs
  },
  selected: { borderColor: colors.figmaYellow },
  visibility: { flexDirection: 'row', gap: spacing.sm },
  choice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: colors.figmaBorder
  },
  choiceSelected: { backgroundColor: colors.figmaYellow, borderColor: colors.figmaYellow },
  choiceTextSelected: { color: colors.ink },
  error: { ...type.body, color: colors.roseLight }
});
