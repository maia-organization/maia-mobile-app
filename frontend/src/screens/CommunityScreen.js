import { RouteMap } from '../components/RouteMap';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../components/BackButton';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { BrandButton } from '../components/BrandButton';
import { CommunityComposer } from '../components/CommunityComposer';
import { useSocialNotifications } from '../hooks/useSocialNotifications';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  blockCommunityUser,
  commentCommunityPost,
  getCommunityFeed,
  getCommunityComments,
  likeCommunityPost,
  reportCommunityPost,
  removeCommunityPhoto,
  unlikeCommunityPost
} from '../services/userApi';
import { colors, fonts, radius, spacing, type } from '../theme';

const reportReasons = ['Contenu inapproprié', 'Harcèlement', 'Désinformation', 'Autre'];

export function CommunityPost({ detail, onOpen, onBlocked, onChanged, post }) {
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState('');
  const [isLiking, setIsLiking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReducedMotion();
  const [error, setError] = useState('');
  const [removingPhoto, setRemovingPhoto] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [success, setSuccess] = useState('');
  const loadComments = useCallback(async () => {
    setCommentsLoading(true);
    setCommentsError('');
    try {
      const result = await getCommunityComments(post.id);
      setComments(result.comments);
    } catch (nextError) {
      setCommentsError(nextError.message);
    } finally {
      setCommentsLoading(false);
    }
  }, [post.id]);

  useFocusEffect(
    useCallback(() => {
      if (detail) void loadComments();
    }, [detail, loadComments])
  );

  const like = async () => {
    if (isLiking) return;
    setIsLiking(true);
    setError('');
    try {
      await (post.liked_by_me ? unlikeCommunityPost(post.id) : likeCommunityPost(post.id));
      if (!reduceMotion) {
        scale.setValue(1.25);
        Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
      }
      await onChanged();
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsLiking(false);
    }
  };
  const sendComment = async () => {
    if (!comment.trim() || isSending) return;
    setIsSending(true);
    setError('');
    try {
      await commentCommunityPost(post.id, comment);
      setComment('');
      await Promise.all([loadComments(), onChanged()]);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsSending(false);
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
  const removePhoto = async (photoId) => {
    if (removingPhoto) return;
    setRemovingPhoto(true);
    setError('');
    try {
      await removeCommunityPhoto(post.id, photoId);
      await onChanged();
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setRemovingPhoto(false);
    }
  };
  const hasMetrics = post.distance != null && post.duration != null;
  const PostContent = detail ? View : Pressable;
  return (
    <View style={styles.post}>
      <PostContent
        accessibilityRole={detail ? undefined : 'button'}
        accessibilityLabel={detail ? undefined : `Voir la publication de ${post.author_name}`}
        onPress={detail ? undefined : onOpen}
        style={styles.postContent}
      >
        <View style={styles.postHeading}>
          <ProfileAvatar name={post.author_name} photo={post.author_photo} />
          <View style={styles.authorInfo}>
            <Text style={styles.author}>{post.author_name}</Text>
            {!!post.created_at && (
              <Text style={styles.interactions}>
                {new Date(post.created_at).toLocaleDateString('fr-FR')}
              </Text>
            )}
          </View>
          {post.visibility === 'private' && <Text style={styles.interactions}>Privée</Text>}
        </View>
        {hasMetrics && (
          <View style={styles.performanceCard}>
            <Text style={styles.performance}>
              {Number(post.distance).toFixed(2)} km · {Math.round(Number(post.duration) / 60)} min
              {post.average_pace != null ? ` · ${Number(post.average_pace).toFixed(1)} min/km` : ''}
            </Text>
          </View>
        )}
        {!!post.message && (
          <Text style={styles.message} numberOfLines={detail ? undefined : 5}>
            {post.message}
          </Text>
        )}
        {!!post.route?.length && <RouteMap coordinates={post.route} />}
        {(post.photos ?? []).map((photo, index) => (
          <View key={photo.id}>
            <Image
              accessibilityLabel={`Photo de la publication ${index + 1}`}
              cachePolicy="none"
              contentFit="contain"
              source={{ uri: photo.uri }}
              style={styles.postPhoto}
            />
            {detail && post.is_owner && (
              <BrandButton
                compact
                variant="ghost"
                disabled={removingPhoto}
                onPress={() => void removePhoto(photo.id)}
              >
                Retirer la photo {index + 1}
              </BrandButton>
            )}
          </View>
        ))}
      </PostContent>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.liked_by_me ? 'Retirer mon j’aime' : 'J’aime'}
          accessibilityHint={`${post.likes_count || 0} j’aime`}
          accessibilityState={{ selected: !!post.liked_by_me, disabled: isLiking }}
          disabled={isLiking}
          onPress={() => void like()}
          style={styles.iconAction}
        >
          <Animated.Text
            style={[styles.heart, post.liked_by_me && styles.liked, { transform: [{ scale }] }]}
          >
            {post.liked_by_me ? '♥' : '♡'}
          </Animated.Text>
          <Text style={styles.interactions}>{post.likes_count || 0}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${post.comments_count || 0} commentaires, ouvrir la publication`}
          onPress={onOpen}
          style={styles.iconAction}
          disabled={detail}
        >
          <View style={styles.bubble}>
            <View style={styles.bubbleTail} />
          </View>
          <Text style={styles.interactions}>{post.comments_count || 0}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Plus d’actions"
          accessibilityState={{ expanded: showActions }}
          onPress={() => setShowActions((current) => !current)}
          style={[styles.iconAction, styles.moreAction]}
        >
          <Text style={styles.more}>⋯</Text>
        </Pressable>
      </View>
      {showActions && (
        <View style={styles.actions}>
          <BrandButton
            compact
            onPress={() => {
              setError('');
              setSuccess('');
              setReporting((current) => !current);
            }}
            variant="ghost"
          >
            Signaler
          </BrandButton>
          <BrandButton compact onPress={() => void block()} variant="ghost">
            Bloquer
          </BrandButton>
        </View>
      )}
      {detail && (
        <View style={styles.comments}>
          <Text style={styles.author}>Commentaires</Text>
          {commentsLoading ? <ActivityIndicator color={colors.figmaYellow} /> : null}
          {!!commentsError && (
            <>
              <Text accessibilityLiveRegion="polite" style={styles.errorText}>
                {commentsError}
              </Text>
              <BrandButton onPress={() => void loadComments()} variant="ghost">
                Réessayer
              </BrandButton>
            </>
          )}
          {!commentsLoading && !commentsError && comments.length === 0 && (
            <Text style={styles.interactions}>Aucun commentaire</Text>
          )}
          {comments.map((item) => (
            <View key={item.id} style={styles.commentRow}>
              <View style={styles.postHeading}>
                <ProfileAvatar name={item.author_name} photo={item.author_photo} size={32} />
                <Text style={styles.author}>{item.author_name}</Text>
              </View>
              <Text style={styles.message}>{item.message}</Text>
            </View>
          ))}
          <View style={styles.actions}>
            <TextInput
              accessibilityLabel={`Commenter ${post.author_name}`}
              onChangeText={setComment}
              placeholder="Écrire un commentaire…"
              placeholderTextColor={colors.muted}
              style={styles.comment}
              value={comment}
              maxLength={500}
              editable={!isSending}
            />
            <BrandButton
              compact
              disabled={isSending || !comment.trim()}
              onPress={() => void sendComment()}
              variant="secondary"
            >
              Envoyer
            </BrandButton>
          </View>
        </View>
      )}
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
  const { data: inbox, reload: reloadInbox } = useSocialNotifications();
  const unread = inbox?.notifications.filter((item) => item.unread).length || 0;
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [posts, setPosts] = useState([]);
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);
  const blockedAuthors = useRef(new Set());
  const feedRequest = useRef(0);
  const scrollView = useRef(null);

  const hideBlockedAuthor = useCallback(
    (authorId) => {
      blockedAuthors.current.add(authorId);
      setPosts((currentPosts) => currentPosts.filter((post) => post.author_id !== authorId));
      setSelectedPostId(null);
      void reloadInbox();
    },
    [reloadInbox]
  );

  const loadFeed = useCallback(async (refreshing = false) => {
    const requestId = ++feedRequest.current;
    if (refreshing) setIsRefreshing(true);
    else setIsLoading(true);
    setError('');

    try {
      const { posts: nextPosts } = await getCommunityFeed();
      if (requestId === feedRequest.current) {
        setPosts(nextPosts.filter((post) => !blockedAuthors.current.has(post.author_id)));
      }
    } catch (nextError) {
      if (requestId === feedRequest.current) setError(nextError.message);
    } finally {
      if (requestId === feedRequest.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadFeed();
      const refreshInterval = setInterval(() => void loadFeed(true), 30000);

      return () => clearInterval(refreshInterval);
    }, [loadFeed])
  );

  useFocusEffect(
    useCallback(() => {
      if (!composerOpen && !selectedPostId) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        setComposerOpen(false);
        setSelectedPostId(null);
        return true;
      });
      return () => subscription.remove();
    }, [composerOpen, selectedPostId])
  );

  useEffect(() => {
    if (composerOpen || selectedPostId) scrollView.current?.scrollTo({ y: 0, animated: false });
  }, [composerOpen, selectedPostId]);

  const selectedPost = posts.find((post) => post.id === selectedPostId);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        ref={scrollView}
        contentContainerStyle={styles.screen}
        refreshControl={
          <RefreshControl
            onRefresh={() => {
              void loadFeed(true);
              void reloadInbox();
            }}
            refreshing={isRefreshing}
            tintColor={colors.honey}
          />
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {composerOpen ? (
          <CommunityComposer
            posts={posts}
            onClose={() => setComposerOpen(false)}
            onPublished={async () => {
              setComposerOpen(false);
              await loadFeed(true);
            }}
          />
        ) : selectedPostId ? (
          <>
            <BackButton onPress={() => setSelectedPostId(null)} />
            <Text style={styles.title}>Publication</Text>
            {selectedPost ? (
              <CommunityPost
                detail
                post={selectedPost}
                onBlocked={hideBlockedAuthor}
                onChanged={() => loadFeed(true)}
              />
            ) : (
              <Text style={styles.stateText}>Publication indisponible.</Text>
            )}
          </>
        ) : (
          <>
            <View style={styles.header}>
              <View style={styles.headerRow}>
                <Text style={styles.title}>Communauté</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Nouvelle publication"
                  onPress={() => setComposerOpen(true)}
                  style={styles.addButton}
                >
                  <Text style={styles.addText}>+ Publier</Text>
                </Pressable>
              </View>
              <View style={styles.links}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    unread
                      ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}`
                      : 'Notifications'
                  }
                  onPress={() => navigation.navigate('SocialNotifications')}
                  style={styles.linkButton}
                >
                  <Text style={[styles.linkText, unread > 0 && styles.hasUnread]}>
                    Notifications{unread > 0 ? ` · ${unread}` : ''}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('Messages')}
                  style={styles.linkButton}
                >
                  <Text style={styles.linkText}>Messages</Text>
                </Pressable>
              </View>
              <View style={styles.links}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('Groups')}
                  style={styles.linkButton}
                >
                  <Text style={styles.linkText}>Groupes</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('Follows')}
                  style={styles.linkButton}
                >
                  <Text style={styles.linkText}>Abonnements</Text>
                </Pressable>
              </View>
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
                  Partage un message ou une séance avec la communauté.
                </Text>
              </View>
            ) : null}

            {!isLoading && !error
              ? posts.map((post) => (
                  <CommunityPost
                    key={post.id}
                    onBlocked={hideBlockedAuthor}
                    onChanged={() => loadFeed(true)}
                    onOpen={() => setSelectedPostId(post.id)}
                    post={post}
                  />
                ))
              : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.lg, padding: spacing.xl },
  header: { gap: spacing.md },
  title: { ...type.title, color: colors.figmaText },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  links: { flexDirection: 'row', gap: spacing.xs },
  linkButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    justifyContent: 'center',
    alignItems: 'center'
  },
  hasUnread: { color: colors.figmaYellow },
  linkText: { color: colors.figmaText, fontFamily: fonts.body, fontSize: 12 },
  addButton: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    backgroundColor: colors.figmaYellow,
    alignItems: 'center',
    justifyContent: 'center'
  },
  addText: { ...type.action, color: colors.ink },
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
  postContent: { gap: spacing.md },
  postPhoto: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.md,
    backgroundColor: colors.surface
  },
  postHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  authorInfo: { flex: 1 },
  author: { ...type.action, color: colors.figmaText },
  performanceCard: { backgroundColor: colors.ink, borderRadius: radius.md, padding: spacing.md },
  iconAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center'
  },
  heart: { color: colors.figmaText, fontSize: 29, lineHeight: 34 },
  liked: { color: colors.rose },
  bubble: {
    width: 19,
    height: 16,
    borderRadius: 5,
    borderColor: colors.figmaText,
    borderWidth: 1.5
  },
  bubbleTail: {
    position: 'absolute',
    width: 5,
    height: 5,
    bottom: -3,
    left: 4,
    backgroundColor: colors.surface,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: colors.figmaText,
    transform: [{ rotate: '45deg' }]
  },
  moreAction: { marginLeft: 'auto' },
  more: { color: colors.figmaText, fontSize: 27 },
  comments: {
    gap: spacing.md,
    borderTopColor: colors.figmaBorder,
    borderTopWidth: 1,
    paddingTop: spacing.md
  },
  commentRow: {
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderBottomColor: colors.figmaBorder,
    borderBottomWidth: 1
  },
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
