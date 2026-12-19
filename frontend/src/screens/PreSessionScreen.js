import { useRef, useState } from 'react';
import { ScrollView, Text, View, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandButton } from '../components/BrandButton';
import { startSession } from '../services/userApi';
import { colors, spacing, type } from '../theme';

export function PreSessionScreen({ navigation, route }) {
  const starting = useRef(false);
  const [feedback, setFeedback] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const recover = feedback.energy <= 2 || feedback.fatigue >= 4 || feedback.pain >= 4;
  const workout = route.params?.workout;
  const adaptedDuration = Math.max(10, (workout?.duration || 30) - 10);
  const start = async (skip, accept) => {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    setError('');
    try {
      const { session_id: sessionId, steps } = await startSession({
        type: workout.type,
        intensity: workout.intensity,
        ...(skip ? {} : { pre_feedback: feedback, accept_adaptation: accept })
      });
      navigation.replace('Session', {
        sessionId,
        ...(steps ? { steps } : {}),
        workout: accept ? { ...workout, duration: adaptedDuration, intensity: 'low' } : workout
      });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      starting.current = false;
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.screen}>
        <Text style={styles.title}>Comment te sens-tu avant de courir ?</Text>
        <Text style={styles.text}>
          Cette étape est facultative. Ton ressenti avant course sera conservé séparément du
          ressenti après.
        </Text>
        {[
          ['energy', 'Énergie'],
          ['fatigue', 'Fatigue'],
          ['pain', 'Douleur'],
          ['motivation', 'Motivation']
        ].map(([key, label]) => (
          <View key={key}>
            <Text style={styles.text}>{label} — de 1 (faible) à 5 (forte)</Text>
            <View style={styles.row}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityLabel={`${label} ${value}`}
                  accessibilityState={{ selected: feedback[key] === value }}
                  disabled={busy}
                  onPress={() => setFeedback((current) => ({ ...current, [key]: value }))}
                  style={[styles.option, feedback[key] === value && styles.selected]}
                >
                  <Text style={styles.text}>{value}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        {recover && (
          <>
            <Text style={styles.text}>
              Tu peux alléger cette séance : intensité douce, {adaptedDuration} minutes au lieu de{' '}
              {workout?.duration || 30}. Tu gardes le choix.
            </Text>
            <BrandButton disabled={busy} onPress={() => void start(false, true)}>
              Choisir la séance allégée
            </BrandButton>
          </>
        )}
        {!!error && (
          <Text accessibilityRole="alert" style={styles.text}>
            {error}
          </Text>
        )}
        <BrandButton
          disabled={busy || !Object.keys(feedback).length}
          onPress={() => void start(false, false)}
        >
          Garder ma séance et démarrer
        </BrandButton>
        <BrandButton disabled={busy} variant="ghost" onPress={() => void start(true, false)}>
          Passer et démarrer
        </BrandButton>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink },
  screen: { padding: spacing.xl, gap: spacing.lg },
  title: { ...type.figmaTitle, color: colors.figmaText },
  text: { ...type.body, color: colors.figmaText },
  row: { flexDirection: 'row', gap: spacing.sm },
  option: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    borderRadius: 12
  },
  selected: { backgroundColor: colors.rose }
});
