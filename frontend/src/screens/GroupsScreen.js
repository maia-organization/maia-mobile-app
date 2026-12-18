import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { BrandButton } from '../components/BrandButton';
import { createRunningGroup, getRunningGroups, joinRunningGroup } from '../services/userApi';
import { colors, radius, spacing, type } from '../theme';

export function GroupsScreen({ navigation }) {
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ level: '', name: '', objective: '', visibility: 'public' });
  const load = useCallback(async () => {
    setError('');
    try {
      setGroups((await getRunningGroups()).groups);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );
  const create = async () => {
    setError('');
    try {
      const { group } = await createRunningGroup(form);
      setCreating(false);
      setForm({ level: '', name: '', objective: '', visibility: 'public' });
      navigation.navigate('GroupDetail', { group: { ...group, is_member: true } });
    } catch (nextError) {
      setError(nextError.message);
    }
  };
  const join = async (id) => {
    try {
      await joinRunningGroup(id);
      await load();
      navigation.navigate('GroupDetail', {
        group: { ...groups.find((group) => group.id === id), is_member: true }
      });
    } catch (nextError) {
      setError(nextError.message);
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.screen}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.eyebrow}>ENTRE RUNNEUSES</Text>
        <Text style={styles.title}>Les groupes.</Text>
        <Text style={styles.subtitle}>Trouvez des personnes avec qui partager votre objectif.</Text>
        <BrandButton onPress={() => setCreating(!creating)}>
          {creating ? 'Annuler' : 'Créer un groupe'}
        </BrandButton>
        {creating ? (
          <View style={styles.card}>
            <TextInput
              accessibilityLabel="Nom du groupe"
              onChangeText={(name) => setForm({ ...form, name })}
              placeholder="Nom du groupe"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={form.name}
            />
            <TextInput
              accessibilityLabel="Niveau du groupe"
              onChangeText={(level) => setForm({ ...form, level })}
              placeholder="Niveau"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={form.level}
            />
            <TextInput
              accessibilityLabel="Objectif du groupe"
              onChangeText={(objective) => setForm({ ...form, objective })}
              placeholder="Objectif commun"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={form.objective}
            />
            <View style={styles.visibilityOptions}>
              <BrandButton
                accessibilityLabel="Visibilité publique"
                compact
                onPress={() => setForm({ ...form, visibility: 'public' })}
                variant={form.visibility === 'public' ? 'secondary' : 'ghost'}
              >
                Public
              </BrandButton>
              <BrandButton
                accessibilityLabel="Visibilité privée"
                compact
                onPress={() => setForm({ ...form, visibility: 'private' })}
                variant={form.visibility === 'private' ? 'secondary' : 'ghost'}
              >
                Privé
              </BrandButton>
            </View>
            <BrandButton onPress={() => void create()} variant="secondary">
              Créer
            </BrandButton>
          </View>
        ) : null}
        {loading ? <ActivityIndicator color={colors.honey} /> : null}
        {!!error && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        )}
        {!loading && !error && groups.length === 0 ? (
          <Text style={styles.subtitle}>Aucun groupe pour le moment.</Text>
        ) : null}
        {groups.map((group) => (
          <View key={group.id} style={styles.card}>
            <Text style={styles.name}>{group.name}</Text>
            <Text style={styles.subtitle}>
              {group.level} · {group.objective}
            </Text>
            <Text style={styles.subtitle}>
              {group.members_count} membres · {group.visibility}
            </Text>
            {group.is_member ? (
              <BrandButton
                compact
                onPress={() => navigation.navigate('GroupDetail', { group })}
                variant="secondary"
              >
                Ouvrir le groupe
              </BrandButton>
            ) : (
              <BrandButton compact onPress={() => void join(group.id)} variant="secondary">
                Rejoindre
              </BrandButton>
            )}
          </View>
        ))}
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
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg
  },
  name: { ...type.action, color: colors.honey },
  visibilityOptions: { flexDirection: 'row', gap: spacing.sm },
  input: {
    borderBottomColor: colors.figmaBorder,
    borderBottomWidth: 1,
    color: colors.white,
    paddingVertical: spacing.sm
  },
  error: { ...type.body, color: colors.roseLight }
});
