import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { BrandButton } from '../components/BrandButton';
import { useSocialNotifications } from '../hooks/useSocialNotifications';
import { colors, radius, spacing, type } from '../theme';
import { CommunityPost } from './CommunityScreen';

export function SocialNotificationsScreen({ navigation, route }) {
  const notificationId = route.params?.notificationId;
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        key={notificationId || 'inbox'}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.title}>{notificationId ? 'Publication' : 'Notifications'}</Text>
        <SocialContent navigation={navigation} notificationId={notificationId} />
      </ScrollView>
    </SafeAreaView>
  );
}

function SocialContent({ navigation, notificationId }) {
  const { data, error, reload } = useSocialNotifications(notificationId);
  if (error) {
    return (
      <View style={styles.card}>
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
        <BrandButton variant="secondary" onPress={() => void reload()}>
          Réessayer
        </BrandButton>
      </View>
    );
  }
  if (!data)
    return <ActivityIndicator accessibilityLabel="Chargement" color={colors.figmaYellow} />;
  if (notificationId) {
    return (
      <CommunityPost
        detail
        post={data.post}
        onChanged={reload}
        onBlocked={() => navigation.goBack()}
      />
    );
  }
  if (!data.notifications.length) {
    return (
      <Text style={styles.body}>
        Aucune notification pour le moment. Tu peux activer les notifications de la communauté dans
        les réglages de ton profil.
      </Text>
    );
  }
  return data.notifications.map((item) => (
    <Pressable
      key={item.id}
      accessibilityRole="button"
      accessibilityHint="Ouvrir la publication"
      style={[styles.card, item.unread && styles.unread]}
      onPress={() => navigation.push('SocialNotifications', { notificationId: item.id })}
    >
      {item.unread && <Text style={styles.badge}>Non lue</Text>}
      <Text style={styles.body}>
        {item.actor_name} {item.kind === 'like' ? 'a aimé' : 'a commenté'} ta publication.
      </Text>
      <Text style={styles.date}>{new Date(item.created_at).toLocaleString('fr-FR')}</Text>
    </Pressable>
  ));
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  content: { gap: spacing.lg, padding: spacing.xl },
  title: { ...type.title, color: colors.figmaText },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.sm
  },
  unread: { borderWidth: 1, borderColor: colors.figmaYellow },
  badge: { ...type.action, color: colors.figmaYellow },
  body: { ...type.body, color: colors.figmaText },
  date: { ...type.eyebrow, color: colors.cream },
  error: { ...type.body, color: colors.roseLight }
});
