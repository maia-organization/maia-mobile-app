import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackButton } from '../components/BackButton';
import { BrandButton } from '../components/BrandButton';
import {
  getNotificationSettings,
  getPrivacySettings,
  getWeeklyGoal,
  updateNotificationSettings,
  updatePrivacySettings,
  deleteAccount
} from '../services/userApi';
import { syncPushReminders } from '../services/pushReminders';
import { syncWeeklyGoalReminder } from '../services/weeklyGoalReminder';
import { colors, fonts, spacing, type } from '../theme';

const initialPrivacy = {
  default_run_visibility: 'private',
  profile_visibility: 'private',
  show_cycle: false,
  show_stats: false
};
const initialNotifications = {
  enabled: false,
  preferred_time: 18,
  cycle_notifications: false,
  social_notifications: false,
  workout_notifications: false
};

function NotificationToggle({ disabled, label, onValueChange, value }) {
  return (
    <View style={[styles.notificationItem, disabled && styles.notificationItemDisabled]}>
      <Text style={styles.itemLabel}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        disabled={disabled}
        onValueChange={onValueChange}
        thumbColor={value ? colors.rose20 : colors.tabMuted}
        trackColor={{ false: colors.borderLight, true: colors.rose }}
        value={value}
      />
    </View>
  );
}

function ReminderHour({ disabled, hour, onChange }) {
  return (
    <View style={[styles.notificationItem, disabled && styles.notificationItemDisabled]}>
      <Text style={styles.itemLabel}>Heure des rappels</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Heure précédente"
        disabled={disabled}
        onPress={() => onChange((hour + 23) % 24)}
        style={styles.hourButton}
      >
        <Text style={styles.hourText}>−</Text>
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={styles.hourText}>
        {String(hour).padStart(2, '0')} h
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Heure suivante"
        disabled={disabled}
        onPress={() => onChange((hour + 1) % 24)}
        style={styles.hourButton}
      >
        <Text style={styles.hourText}>+</Text>
      </Pressable>
    </View>
  );
}

function SettingsSection({ title, children, error, loading, onRetry }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {loading ? <ActivityIndicator color={colors.figmaYellow} /> : children}
      {!!error && (
        <View style={styles.feedback}>
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
          <BrandButton onPress={onRetry} variant="ghost">
            Réessayer
          </BrandButton>
        </View>
      )}
    </View>
  );
}

export function ProfileSettingsScreen({ navigation, onLogout }) {
  const [notificationSettings, setNotificationSettings] = useState(null);
  const [privacySettings, setPrivacySettings] = useState(null);
  const [notificationError, setNotificationError] = useState('');
  const [privacyError, setPrivacyError] = useState('');
  const [notificationRetry, setNotificationRetry] = useState(0);
  const [privacyRetry, setPrivacyRetry] = useState(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(true);
  const [isLoadingPrivacy, setIsLoadingPrivacy] = useState(true);
  const [needsPrivacySetup, setNeedsPrivacySetup] = useState(false);
  const [isSavingPrivacy, setIsSavingPrivacy] = useState(false);
  const [privacyFeedback, setPrivacyFeedback] = useState('');
  const [isSavingNotifications, setIsSavingNotifications] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [notificationFeedback, setNotificationFeedback] = useState('');

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setNotificationError('');
      setIsLoadingNotifications(true);
      getNotificationSettings()
        .then(({ settings }) => {
          if (active) setNotificationSettings(settings);
        })
        .catch((error) => {
          if (!active) return;
          if (error.code === 'NOTIFICATION_SETTINGS_NOT_FOUND')
            setNotificationSettings(initialNotifications);
          else {
            setNotificationSettings(null);
            setNotificationError(error.message);
          }
        })
        .finally(() => {
          if (active) setIsLoadingNotifications(false);
        });
      return () => {
        active = false;
      };
      // Changing the retry counter starts a new cancellable request while the screen is focused.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [notificationRetry])
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setPrivacyError('');
      setIsLoadingPrivacy(true);
      getPrivacySettings()
        .then(({ settings }) => {
          if (active) {
            setPrivacySettings(settings);
            setNeedsPrivacySetup(false);
          }
        })
        .catch((error) => {
          if (!active) return;
          if (error.code === 'PRIVACY_SETTINGS_NOT_FOUND') {
            setPrivacySettings(initialPrivacy);
            setNeedsPrivacySetup(true);
          } else {
            setPrivacySettings(null);
            setPrivacyError(error.message);
          }
        })
        .finally(() => {
          if (active) setIsLoadingPrivacy(false);
        });
      return () => {
        active = false;
      };
      // Changing the retry counter starts a new cancellable request while the screen is focused.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [privacyRetry])
  );

  const updateNotifications = (changes) => {
    setNotificationSettings((current) => ({ ...current, ...changes }));
    setNotificationFeedback('');
  };

  const savePrivacy = async (next) => {
    if (!next || isSavingPrivacy) return;
    setIsSavingPrivacy(true);
    setPrivacyFeedback('');
    try {
      const { settings } = await updatePrivacySettings(next);
      setPrivacySettings(settings);
      setNeedsPrivacySetup(false);
      setPrivacyFeedback('Préférences enregistrées.');
    } catch (error) {
      setPrivacyFeedback(error.message);
    } finally {
      setIsSavingPrivacy(false);
    }
  };

  const updatePrivacy = (changes) => {
    if (!privacySettings || isSavingPrivacy) return;
    const next = { ...privacySettings, ...changes };
    if (needsPrivacySetup) setPrivacySettings(next);
    else void savePrivacy(next);
  };

  const saveNotifications = async () => {
    if (!notificationSettings || isSavingNotifications) return;

    setIsSavingNotifications(true);
    setNotificationFeedback('');

    try {
      const { settings } = await updateNotificationSettings(notificationSettings);
      setNotificationSettings(settings);
      const feedback = ['Préférences enregistrées.'];
      const status = await syncPushReminders(settings).catch(() => 'failed');
      if (status === 'denied')
        feedback.push(
          'Autorise les notifications dans les réglages de ton téléphone pour recevoir les alertes.'
        );
      if (status === 'failed')
        feedback.push('Impossible de synchroniser les notifications sur cet appareil. Réessaie.');
      if (
        status === 'web' &&
        settings.enabled &&
        (settings.workout_notifications || settings.cycle_notifications)
      )
        feedback.push('Les rappels sont disponibles sur mobile.');
      try {
        const allowsReminders =
          settings.enabled && settings.workout_notifications && status !== 'denied';
        const goal = allowsReminders ? (await getWeeklyGoal()).goal : null;
        await syncWeeklyGoalReminder(Boolean(goal?.reminder_enabled));
      } catch {
        feedback.push('Le rappel hebdomadaire reste à actualiser.');
      }
      setNotificationFeedback(feedback.join(' '));
    } catch (nextError) {
      setNotificationFeedback(nextError.message);
    } finally {
      setIsSavingNotifications(false);
    }
  };

  const handleLogout = async () => {
    try {
      await onLogout();
      navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
    } catch (error) {
      Alert.alert('Impossible de se déconnecter', error.message);
    }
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

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen}>
        <BrandButton onPress={() => navigation.navigate('RunningPreferences')} variant="ghost">
          Préférences de course
        </BrandButton>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Paramètres</Text>
        <SettingsSection
          title="Mes notifications"
          loading={isLoadingNotifications}
          error={notificationError}
          onRetry={() => setNotificationRetry((value) => value + 1)}
        >
          {notificationSettings ? (
            <>
              <NotificationToggle
                disabled={isSavingNotifications}
                label="Recevoir des notifications"
                onValueChange={(enabled) => updateNotifications({ enabled })}
                value={notificationSettings?.enabled || false}
              />
              <NotificationToggle
                disabled={isSavingNotifications || !notificationSettings?.enabled}
                label="Entraînements"
                onValueChange={(workout_notifications) =>
                  updateNotifications({ workout_notifications })
                }
                value={notificationSettings?.workout_notifications || false}
              />
              <NotificationToggle
                disabled={isSavingNotifications || !notificationSettings?.enabled}
                label="Conseils liés à mon cycle"
                onValueChange={(cycle_notifications) =>
                  updateNotifications({ cycle_notifications })
                }
                value={notificationSettings?.cycle_notifications || false}
              />
              <NotificationToggle
                disabled={isSavingNotifications || !notificationSettings?.enabled}
                label="Communauté"
                onValueChange={(social_notifications) =>
                  updateNotifications({ social_notifications })
                }
                value={notificationSettings?.social_notifications || false}
              />
              <ReminderHour
                disabled={
                  isSavingNotifications ||
                  !notificationSettings.enabled ||
                  !(
                    notificationSettings.workout_notifications ||
                    notificationSettings.cycle_notifications
                  )
                }
                hour={notificationSettings.preferred_time ?? 18}
                onChange={(preferred_time) => updateNotifications({ preferred_time })}
              />
              <Text style={styles.notificationFeedback}>
                À l’heure de ton téléphone, un seul rappel pour ta séance et les conseils de début
                de phase estimée. Active Communauté pour retrouver les mentions « J’aime » et les
                commentaires dans tes notifications, sur mobile et sur le web.
              </Text>
              <View style={styles.notificationAction}>
                <BrandButton
                  disabled={isSavingNotifications}
                  onPress={() => void saveNotifications()}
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
            </>
          ) : null}
        </SettingsSection>
        <SettingsSection
          title="Confidentialité"
          loading={isLoadingPrivacy}
          error={privacyError}
          onRetry={() => setPrivacyRetry((value) => value + 1)}
        >
          {privacySettings ? (
            <>
              {needsPrivacySetup ? (
                <Text style={styles.help}>
                  Choisis ce que tu souhaites partager, puis enregistre tes préférences.
                </Text>
              ) : null}
              <NotificationToggle
                disabled={isSavingPrivacy}
                label="Profil public"
                onValueChange={(value) =>
                  updatePrivacy({ profile_visibility: value ? 'public' : 'private' })
                }
                value={privacySettings?.profile_visibility === 'public'}
              />
              <NotificationToggle
                disabled={isSavingPrivacy}
                label="Afficher mes statistiques"
                onValueChange={(show_stats) => updatePrivacy({ show_stats })}
                value={privacySettings?.show_stats || false}
              />
              <NotificationToggle
                disabled={isSavingPrivacy}
                label="Afficher mes informations de cycle"
                onValueChange={(show_cycle) => updatePrivacy({ show_cycle })}
                value={privacySettings?.show_cycle || false}
              />

              {needsPrivacySetup ? (
                <BrandButton
                  disabled={isSavingPrivacy}
                  onPress={() => void savePrivacy(privacySettings)}
                >
                  Enregistrer ma confidentialité
                </BrandButton>
              ) : null}
              {!!privacyFeedback && (
                <Text accessibilityLiveRegion="polite" style={styles.notificationFeedback}>
                  {privacyFeedback}
                </Text>
              )}
            </>
          ) : null}
        </SettingsSection>
        <View style={styles.section}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleLogout()}
            style={styles.accountAction}
          >
            <Text style={styles.accountActionText}>Se déconnecter</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Supprimer mon compte"
            accessibilityRole="button"
            accessibilityState={{ disabled: isDeletingAccount }}
            disabled={isDeletingAccount}
            onPress={confirmAccountDeletion}
            testID="delete-account-button"
            style={styles.accountAction}
          >
            <Text style={[styles.accountActionText, styles.destructive]}>
              {isDeletingAccount ? 'Suppression…' : 'Supprimer mon compte'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.xl, padding: spacing.xl },
  title: { ...type.title, color: colors.figmaText },
  section: { gap: spacing.md },
  sectionTitle: { ...type.subtitle, color: colors.figmaText },
  itemLabel: { flex: 1, ...type.body, color: colors.figmaText },
  notificationItem: {
    alignItems: 'center',
    borderBottomColor: colors.figmaBorder,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    paddingVertical: spacing.xs
  },
  hourButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.figmaBorder,
    borderWidth: 1,
    borderRadius: 22
  },
  hourText: { ...type.action, color: colors.figmaText },
  notificationItemDisabled: { opacity: 0.5 },
  notificationAction: { gap: spacing.sm },
  notificationFeedback: {
    color: colors.figmaText,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19
  },
  feedback: { gap: spacing.sm },
  help: { ...type.body, color: colors.tabMuted },
  error: { ...type.body, color: colors.roseLight },
  accountAction: {
    minHeight: 44,
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.figmaBorder
  },
  accountActionText: { ...type.action, color: colors.figmaText },
  destructive: { color: colors.roseLight }
});
