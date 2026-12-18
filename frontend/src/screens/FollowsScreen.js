import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { BrandButton } from '../components/BrandButton';
import { followUser, getFollows, getMessageMembers, unfollowUser } from '../services/userApi';
import { colors, radius, spacing, type } from '../theme';
export function FollowsScreen({ navigation }) {
  const [members, setMembers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const [all, current] = await Promise.all([getMessageMembers(), getFollows()]);
      setMembers(all.members);
      setFollowing(current.follows);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );
  const toggle = async (member) => {
    try {
      if (following.some((item) => item.id === member.id)) await unfollowUser(member.id);
      else await followUser(member.id);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.screen}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.eyebrow}>COMMUNAUTÉ</Text>
        <Text style={styles.title}>Mes abonnements.</Text>
        <Text style={styles.subtitle}>
          Les publications de ces runneuses apparaissent en priorité.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {members.map((member) => {
          const active = following.some((item) => item.id === member.id);
          return (
            <View key={member.id} style={styles.card}>
              <View style={styles.identity}>
                <ProfileAvatar name={member.name} photo={member.profilePhoto} size={32} />
                <Text style={styles.name}>{member.name}</Text>
              </View>
              <BrandButton compact onPress={() => void toggle(member)} variant="secondary">
                {active ? 'Se désabonner' : 'Suivre'}
              </BrandButton>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.lg, padding: spacing.xl },
  eyebrow: { ...type.eyebrow, color: colors.figmaYellow },
  title: { ...type.title, color: colors.figmaText },
  subtitle: { ...type.body, color: colors.figmaText },
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.lg
  },
  identity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { flexShrink: 1, ...type.action, color: colors.honey },
  error: { ...type.body, color: colors.roseLight }
});
