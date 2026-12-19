import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfileAvatar } from '../components/ProfileAvatar';
import { ProfilePhotoEditor } from '../components/ProfilePhotoEditor';
import { BrandButton } from '../components/BrandButton';
import { getProfile } from '../services/userApi';
import { colors, fonts, spacing, type } from '../theme';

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
      <View>{children}</View>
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

export function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setError('');
      setIsLoading(true);
      getProfile()
        .then(({ user }) => {
          if (active) setProfile(user);
        })
        .catch((nextError) => {
          if (active) setError(nextError.message);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
      return () => {
        active = false;
      };
      // Changing the retry counter starts a new cancellable request while the screen is focused.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [retry])
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <ProfileAvatar name={profile?.name} photo={profile?.profilePhoto} size={56} />
          <View style={styles.identity}>
            <Text style={styles.title}>{profile?.name || 'Mon profil'}</Text>
            {profile?.email ? <Text style={styles.subtitle}>{profile.email}</Text> : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Paramètres"
            onPress={() => navigation.navigate('ProfileSettings')}
            style={({ pressed }) => [styles.settings, pressed && styles.pressed]}
          >
            <Text style={styles.settingsIcon}>⚙︎</Text>
          </Pressable>
        </View>
        {isLoading ? <ActivityIndicator color={colors.figmaYellow} /> : null}
        {!!error && (
          <View style={styles.section}>
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {error}
            </Text>
            <BrandButton onPress={() => setRetry((value) => value + 1)} variant="ghost">
              Réessayer
            </BrandButton>
          </View>
        )}
        {profile ? (
          <>
            <ProfilePhotoEditor
              name={profile.name}
              photo={profile.profilePhoto}
              onSaved={(profilePhoto) => setProfile((current) => ({ ...current, profilePhoto }))}
            />
            <ProfileSection title="Mes informations">
              <ProfileItem label="Date de naissance" value={displayValue(profile.birthdate)} />
              <ProfileItem label="Poids" value={displayValue(profile.weight, ' kg')} />
              <ProfileItem label="Taille" value={displayValue(profile.height, ' cm')} />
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
            </ProfileSection>
            <ProfileSection title="Mon cycle">
              <ProfileItem
                label="Début des dernières règles"
                value={displayValue(profile.cycleStartDate)}
              />
              <ProfileItem
                label="Durée moyenne"
                value={displayValue(profile.cycleLength, ' jours')}
              />
              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('Cycle')}
                style={styles.link}
              >
                <Text style={styles.linkText}>Voir et ajuster mon cycle</Text>
                <Text style={styles.linkText}>›</Text>
              </Pressable>
            </ProfileSection>
            <BrandButton onPress={() => navigation.navigate('ProfileSetup', { source: 'Profile' })}>
              {profile.birthdate && profile.weight && profile.height
                ? 'Modifier mon profil'
                : 'Compléter mon profil'}
            </BrandButton>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.xl, padding: spacing.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  identity: { flex: 1 },
  title: { ...type.subtitle, color: colors.figmaText },
  subtitle: { ...type.body, fontSize: 12, color: colors.tabMuted },
  settings: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.figmaBorder
  },
  settingsIcon: { color: colors.figmaYellow, fontSize: 24 },
  pressed: { opacity: 0.65 },
  section: { gap: spacing.sm },
  sectionTitle: { ...type.subtitle, color: colors.figmaText },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomColor: colors.figmaBorder,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
    paddingVertical: spacing.md
  },
  itemLabel: { flex: 1, ...type.body, color: colors.tabMuted },
  itemValue: { flex: 1, ...type.body, color: colors.figmaText, textAlign: 'right' },
  link: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  linkText: { color: colors.figmaYellow, fontFamily: fonts.strong, fontSize: 14 },
  error: { ...type.body, color: colors.roseLight }
});
