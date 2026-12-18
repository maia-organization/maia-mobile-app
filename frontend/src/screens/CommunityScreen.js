import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import {
  blockCommunityUser,
  commentCommunityPost,
  getCommunityFeed,
  likeCommunityPost,
  reportCommunityPost
} from '../services/userApi';
import { colors, fonts, radius, spacing, type } from '../theme';

const reportReasons = ['Contenu inapproprié', 'Harcèlement', 'Désinformation', 'Autre'];

function CommunityPost({ onBlocked, onChanged, post }) {
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [success, setSuccess] = useState('');
  const like = async () => {
    try {
      await likeCommunityPost(post.id);
      await onChanged();
    } catch (nextError) {
      setError(nextError.message);
    }
  };
  const sendComment = async () => {
    if (!comment.trim()) return;
    try {
      await commentCommunityPost(post.id, comment);
      setComment('');
      await onChanged();
    } catch (nextError) {
      setError(nextError.message);
    }
  };
  const report = async () => {
    if (!reportReason) {
      setError('Choisis le motif du signalement.');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await reportCommunityPost(post.id, reportReason);
      setReporting(false);
      setReportReason('');
      setSuccess('Signalement envoyé. Merci de contribuer à une communauté sûre.');
    } catch (nextError) {
      setError(nextError.message);
    }
  };
  const block = async () => {
    setError('');
    setSuccess('');
    try {
      await blockCommunityUser(post.author_id);
      onBlocked(post.author_id);
    } catch (nextError) {
      setError(nextError.message);
    }
  };
  const hasMetrics = [post.distance, post.duration, post.average_pace].every((value) =>
    Number.isFinite(Number(value))
  );
  return (
    <View style={styles.post}>
      <Text style={styles.author}>{post.author_name}</Text>
      {hasMetrics ? (
        <Text style={styles.performance}>
          {Number(post.distance).toFixed(2)} km · {Math.round(Number(post.duration) / 60)} min ·{' '}
          {Number(post.average_pace).toFixed(1)} min/km
        </Text>
      ) : null}
      <Text style={styles.message}>{post.message}</Text>
      <Text style={styles.interactions}>
        {post.likes_count || 0} j’aime · {post.comments_count || 0} commentaires
      </Text>
      <View style={styles.actions}>
        <BrandButton compact onPress={() => void like()} variant="ghost">
          J’aime
        </BrandButton>
        <TextInput
          accessibilityLabel={`Commenter ${post.author_name}`}
          onChangeText={setComment}
          placeholder="Encourager…"
          placeholderTextColor={colors.muted}
          style={styles.comment}
          value={comment}
        />
        <BrandButton compact onPress={() => void sendComment()} variant="secondary">
          Envoyer
        </BrandButton>
      </View>
      <View style={styles.actions}>
        <BrandButton
          compact
          onPress={() => {
            setError('');
            setSuccess('');
            setReporting((isReporting) => !isReporting);
          }}
          variant="ghost"
        >
          Signaler
        </BrandButton>
        <BrandButton compact onPress={() => void block()} variant="ghost">
          Bloquer
        </BrandButton>
      </View>
      {reporting ? (
        <View style={styles.reportForm}>
          <Text style={styles.reportTitle}>Pourquoi signales-tu cette publication ?</Text>
          <View style={styles.reasonOptions}>
            {reportReasons.map((reason) => (
              <BrandButton
                accessibilityLabel={`Motif : ${reason}`}
                compact
                key={reason}
                onPress={() => setReportReason(reason)}
                variant={reportReason === reason ? 'secondary' : 'ghost'}
              >
                {reason}
              </BrandButton>
            ))}
          </View>
          <BrandButton disabled={!reportReason} onPress={() => void report()} variant="secondary">
            Envoyer le signalement
          </BrandButton>
        </View>
      ) : null}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.errorText}>
          {error}
        </Text>
      )}
      {!!success && (
        <Text accessibilityLiveRegion="polite" style={styles.successText}>
          {success}
        </Text>
      )}
    </View>
  );
}

export function CommunityScreen({ navigation }) {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [posts, setPosts] = useState([]);

  const hideBlockedAuthor = useCallback((authorId) => {
    setPosts((currentPosts) => currentPosts.filter((post) => post.author_id !== authorId));
  }, []);

  const loadFeed = useCallback(async (refreshing = false) => {
    if (refreshing) setIsRefreshing(true);
    else setIsLoading(true);
    setError('');

    try {
      const { posts: nextPosts } = await getCommunityFeed();
      setPosts(nextPosts);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFeed();
      const refreshInterval = setInterval(() => void loadFeed(true), 30000);

      return () => clearInterval(refreshInterval);
    }, [loadFeed])
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.screen}
        refreshControl={
          <RefreshControl
            onRefresh={() => void loadFeed(true)}
            refreshing={isRefreshing}
            tintColor={colors.honey}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>ENTRE RUNNEUSES</Text>
          <Text style={styles.title}>La communauté.</Text>
          <Text style={styles.subtitle}>
            Les courses partagées et les encouragements de la communauté, au même endroit.
          </Text>
          <BrandButton onPress={() => navigation.navigate('Messages')} variant="secondary">
            Mes messages
          </BrandButton>
          <BrandButton onPress={() => navigation.navigate('Groups')} variant="ghost">
            Groupes de runneuses
          </BrandButton>
          <BrandButton onPress={() => navigation.navigate('Follows')} variant="ghost">
            Mes abonnements
          </BrandButton>
        </View>

        {isLoading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={colors.honey} />
            <Text style={styles.stateText}>Actualisation du fil…</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.stateCard}>
            <Text accessibilityLiveRegion="polite" style={styles.errorText}>
              {error}
            </Text>
            <BrandButton onPress={() => void loadFeed()} variant="secondary">
              Réessayer
            </BrandButton>
          </View>
        ) : null}

        {!isLoading && !error && posts.length === 0 ? (
          <View style={styles.stateCard}>
            <Text style={styles.emptyTitle}>Le fil prend son élan.</Text>
            <Text style={styles.stateText}>
              Les premières courses partagées apparaîtront ici. Reviens bientôt encourager la
              communauté.
            </Text>
          </View>
        ) : null}

        {!isLoading && !error
          ? posts.map((post) => (
              <CommunityPost
                key={post.id}
                onBlocked={hideBlockedAuthor}
                onChanged={loadFeed}
                post={post}
              />
            ))
          : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.lg, padding: spacing.xl },
  header: { gap: spacing.md },
  eyebrow: { ...type.eyebrow, color: colors.figmaYellow },
  title: { ...type.title, color: colors.figmaText },
  subtitle: { ...type.body, color: colors.figmaText },
  stateCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    gap: spacing.md,
    padding: spacing.xl
  },
  stateText: { ...type.body, color: colors.cream, textAlign: 'center' },
  errorText: { ...type.body, color: colors.roseLight, textAlign: 'center' },
  successText: { ...type.body, color: colors.honey, textAlign: 'center' },
  emptyTitle: { ...type.action, color: colors.honey },
  post: {
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg
  },
  author: { ...type.action, color: colors.honey },
  message: { ...type.body, color: colors.white },
  performance: { color: colors.cream, fontFamily: fonts.strong, fontSize: 14 },
  interactions: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  actions: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  reportForm: {
    backgroundColor: colors.honeySoft,
    borderRadius: radius.sm,
    gap: spacing.sm,
    padding: spacing.md
  },
  reportTitle: { ...type.body, color: colors.cream },
  reasonOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  comment: {
    borderBottomColor: colors.figmaBorder,
    borderBottomWidth: 1,
    color: colors.white,
    flex: 1,
    fontFamily: fonts.body,
    paddingVertical: spacing.sm
  }
});
