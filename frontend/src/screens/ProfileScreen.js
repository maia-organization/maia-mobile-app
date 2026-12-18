import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import {
  getNotificationSettings,
  getPrivacySettings,
  getProfile,
  getWeeklyGoal,
  updateNotificationSettings,
  updatePrivacySettings,
  deleteAccount
} from '../services/userApi';
import { syncWeeklyGoalReminder } from '../services/weeklyGoalReminder';
import { colors, fonts, radius, spacing, type } from '../theme';

const labels = {
  avancee: 'Avancée',
  debutante: 'Débutante',
  endurance: 'Endurance',
  intermediaire: 'Intermédiaire',
  performance: 'Performance',
  regularite: 'Régularité'
};

function displayValue(value, suffix = '') {
  return value === null || value === undefined || value === ''
    ? 'Non renseigné'
    : `${value}${suffix}`;
}

function ProfileSection({ children, title }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function ProfileItem({ label, value }) {
  return (
    <View style={styles.item}>
      <Text style={styles.itemLabel}>{label}</Text>
      <Text style={styles.itemValue}>{value}</Text>
    </View>
  );
}

function NotificationToggle({ disabled, label, onValueChange, value }) {
  return (
    <View style={[styles.notificationItem, disabled && styles.notificationItemDisabled]}>
      <Text style={styles.itemLabel}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        disabled={disabled}
        onValueChange={onValueChange}
        thumbColor={value ? colors.rose : colors.muted}
        trackColor={{ false: colors.borderLight, true: colors.roseDeep }}
        value={value}
      />
    </View>
  );
}

export function ProfileScreen({ navigation, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [notificationSettings, setNotificationSettings] = useState(null);
  const [privacySettings, setPrivacySettings] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingNotifications, setIsSavingNotifications] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [notificationFeedback, setNotificationFeedback] = useState('');

  const loadProfile = useCallback(() => {
    let isActive = true;
    setError('');
    setIsLoading(true);

    Promise.all([getProfile(), getNotificationSettings(), getPrivacySettings()])
      .then(([{ user }, { settings }, { settings: privacy }]) => {
        if (!isActive) return;
        setProfile(user);
        setNotificationSettings(settings);
        setPrivacySettings(privacy);
      })
      .catch((nextError) => {
        if (isActive) setError(nextError.message);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  const updateNotifications = (changes) => {
    setNotificationSettings((current) => ({ ...current, ...changes }));
    setNotificationFeedback('');
  };

  const savePrivacy = async (changes) => {
    if (!privacySettings) return;
    const next = { ...privacySettings, ...changes };
    setPrivacySettings(next);
    try {
      const { settings } = await updatePrivacySettings(next);
      setPrivacySettings(settings);
    } catch (nextError) {
      setError(nextError.message);
    }
  };

  const saveNotifications = async () => {
    if (!notificationSettings) return;

    setIsSavingNotifications(true);
    setNotificationFeedback('');

    try {
      const { settings } = await updateNotificationSettings(notificationSettings);
      setNotificationSettings(settings);
      setNotificationFeedback('Préférences enregistrées.');
      try {
        const allowsReminders = settings.enabled && settings.workout_notifications;
        const goal = allowsReminders ? (await getWeeklyGoal()).goal : null;
        await syncWeeklyGoalReminder(Boolean(goal?.reminder_enabled));
      } catch {
        setNotificationFeedback('Préférences enregistrées. Le rappel local reste à actualiser.');
      }
    } catch (nextError) {
      setNotificationFeedback(nextError.message);
    } finally {
      setIsSavingNotifications(false);
    }
  };

  const handleLogout = async () => {
    await onLogout();
    (navigation.getParent() || navigation).reset({
      index: 0,
      routes: [{ name: 'Welcome' }]
    });
  };

  const handleAccountDeletion = async () => {
    setIsDeletingAccount(true);

    try {
      await deleteAccount();
      Alert.alert('Compte supprimé', 'Tes données personnelles ont bien été supprimées.', [
        { onPress: () => void handleLogout(), text: 'OK' }
      ]);
    } catch (nextError) {
      Alert.alert('Impossible de supprimer le compte', nextError.message);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const confirmAccountDeletion = () => {
    if (isDeletingAccount) return;

    Alert.alert(
      'Supprimer ton compte ?',
      'Cette action supprimera définitivement tes données personnelles et ne peut pas être annulée.',
      [
        { style: 'cancel', text: 'Annuler' },
        { onPress: () => void handleAccountDeletion(), style: 'destructive', text: 'Supprimer' }
      ]
    );
  };

  useFocusEffect(loadProfile);

  if (isLoading) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.honey} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !profile) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <View style={styles.errorScreen}>
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error || 'Ton profil est indisponible pour le moment.'}
          </Text>
          <BrandButton onPress={() => navigation.goBack()} variant="ghost">
            Retour
          </BrandButton>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>MON PROFIL</Text>
          <Text style={styles.title}>Bonjour, {profile.name}.</Text>
          <Text style={styles.subtitle}>
            Retrouve ici les informations qui personnalisent tes runs.
          </Text>
        </View>

        <ProfileSection title="Mes informations">
          <ProfileItem label="Prénom" value={displayValue(profile.name)} />
          <ProfileItem label="E-mail" value={displayValue(profile.email)} />
          <ProfileItem label="Date de naissance" value={displayValue(profile.birthdate)} />
        </ProfileSection>

        <ProfileSection title="Mon profil sportif">
          <ProfileItem
            label="Niveau"
            value={displayValue(labels[profile.level] || profile.level)}
          />
          <ProfileItem
            label="Objectif"
            value={displayValue(labels[profile.goal] || profile.goal)}
          />
          <ProfileItem label="Poids" value={displayValue(profile.weight, ' kg')} />
          <ProfileItem label="Taille" value={displayValue(profile.height, ' cm')} />
        </ProfileSection>

        <ProfileSection title="Mon cycle">
          <ProfileItem
            label="Début des dernières règles"
            value={displayValue(profile.cycleStartDate)}
          />
          <ProfileItem label="Durée moyenne" value={displayValue(profile.cycleLength, ' jours')} />
          <View style={styles.cycleAction}>
            <BrandButton onPress={() => navigation.navigate('Cycle')} variant="secondary">
              Voir et ajuster mon cycle
            </BrandButton>
          </View>
        </ProfileSection>

        <ProfileSection title="Mes notifications">
          <NotificationToggle
            label="Recevoir des notifications"
            onValueChange={(enabled) => updateNotifications({ enabled })}
            value={notificationSettings?.enabled || false}
          />
          <NotificationToggle
            disabled={!notificationSettings?.enabled}
            label="Entraînements"
            onValueChange={(workout_notifications) =>
              updateNotifications({ workout_notifications })
            }
            value={notificationSettings?.workout_notifications || false}
          />
          <NotificationToggle
            disabled={!notificationSettings?.enabled}
            label="Conseils liés à mon cycle"
            onValueChange={(cycle_notifications) => updateNotifications({ cycle_notifications })}
            value={notificationSettings?.cycle_notifications || false}
          />
          <NotificationToggle
            disabled={!notificationSettings?.enabled}
            label="Communauté"
            onValueChange={(social_notifications) => updateNotifications({ social_notifications })}
            value={notificationSettings?.social_notifications || false}
          />
          <View style={styles.notificationAction}>
            <BrandButton
              disabled={isSavingNotifications}
              onPress={saveNotifications}
              variant="secondary"
            >
              {isSavingNotifications ? 'Enregistrement…' : 'Enregistrer mes préférences'}
            </BrandButton>
            {!!notificationFeedback && (
              <Text accessibilityLiveRegion="polite" style={styles.notificationFeedback}>
                {notificationFeedback}
              </Text>
            )}
          </View>
        </ProfileSection>

        <ProfileSection title="Confidentialité">
          <NotificationToggle
            label="Profil public"
            onValueChange={(value) =>
              savePrivacy({ profile_visibility: value ? 'public' : 'private' })
            }
            value={privacySettings?.profile_visibility === 'public'}
          />
          <NotificationToggle
            label="Afficher mes statistiques"
            onValueChange={(show_stats) => savePrivacy({ show_stats })}
            value={privacySettings?.show_stats || false}
          />
          <NotificationToggle
            label="Afficher mes informations de cycle"
            onValueChange={(show_cycle) => savePrivacy({ show_cycle })}
            value={privacySettings?.show_cycle || false}
          />
        </ProfileSection>

        <View style={styles.actions}>
          <BrandButton onPress={() => navigation.navigate('ProfileSetup')}>
            Modifier mon profil
          </BrandButton>
          <BrandButton onPress={() => navigation.navigate('Home')} variant="ghost">
            Retour à l'accueil
          </BrandButton>
          <BrandButton
            accessibilityLabel="Supprimer mon compte"
            disabled={isDeletingAccount}
            onPress={confirmAccountDeletion}
            testID="delete-account-button"
            variant="ghost"
          >
            {isDeletingAccount ? 'Suppression…' : 'Supprimer mon compte'}
          </BrandButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.xl, padding: spacing.xl },
  loading: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  errorScreen: { flex: 1, gap: spacing.lg, justifyContent: 'center', padding: spacing.xl },
  header: { gap: spacing.md },
  eyebrow: { ...type.eyebrow, color: colors.figmaYellow },
  title: { ...type.title, color: colors.figmaText },
  subtitle: { ...type.figmaBody, color: colors.figmaText },
  section: { gap: spacing.sm },
  sectionTitle: { ...type.subtitle, color: colors.figmaText },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden'
  },
  cycleAction: { padding: spacing.md },
  item: {
    borderBottomColor: colors.figmaBorder,
    borderBottomWidth: 1,
    gap: spacing.xs,
    padding: spacing.lg
  },
  itemLabel: { color: colors.cream, fontFamily: fonts.strong, fontSize: 13, letterSpacing: 0 },
  itemValue: {
    color: colors.white,
    fontFamily: fonts.body,
    fontSize: 16,
    letterSpacing: 0,
    lineHeight: 22
  },
  notificationItem: {
    alignItems: 'center',
    borderBottomColor: colors.figmaBorder,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.lg
  },
  notificationItemDisabled: { opacity: 0.5 },
  notificationAction: { gap: spacing.sm, padding: spacing.lg },
  notificationFeedback: {
    color: colors.success,
    fontFamily: fonts.strong,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center'
  },
  actions: { gap: spacing.md },
  error: {
    color: colors.roseLight,
    fontFamily: fonts.strong,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center'
  }
});
