import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandButton } from '../components/BrandButton';
import { TextField } from '../components/TextField';
import { getRunningPreferences, saveRunningPreferences } from '../services/userApi';
import { colors, spacing, type } from '../theme';
const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export function RunningPreferencesScreen({ navigation, route }) {
  const [values, setValues] = useState({
    days: [1, 3, 6],
    frequency: '3',
    duration: '30',
    five_k: '',
    ten_k: ''
  });
  const [stage, setStage] = useState('loading');
  const [error, setError] = useState('');
  const [program, setProgram] = useState([]);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    getRunningPreferences()
      .then(({ preferences }) => {
        if (!active) return;
        if (preferences)
          setValues({
            ...preferences,
            frequency: String(preferences.frequency),
            duration: String(preferences.duration),
            five_k: preferences.five_k ? String(preferences.five_k / 60) : '',
            ten_k: preferences.ten_k ? String(preferences.ten_k / 60) : ''
          });
        setStage('form');
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setStage('loadError');
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  const save = async () => {
    setError('');
    setStage('preparing');
    try {
      const payload = {
        days: values.days,
        frequency: Number(values.frequency),
        duration: Number(values.duration),
        five_k: values.five_k.trim()
          ? Math.round(Number(values.five_k.replace(',', '.')) * 60)
          : null,
        ten_k: values.ten_k.trim() ? Math.round(Number(values.ten_k.replace(',', '.')) * 60) : null
      };
      if (
        !Number.isInteger(payload.frequency) ||
        payload.frequency < 1 ||
        payload.frequency > payload.days.length ||
        !Number.isInteger(payload.duration) ||
        payload.duration < 10 ||
        payload.duration > 180 ||
        [payload.five_k, payload.ten_k].some(
          (value) => value !== null && (!Number.isFinite(value) || value < 300 || value > 18000)
        )
      )
        throw new Error('Vérifie la fréquence, les jours, la durée et les chronos.');
      const result = await saveRunningPreferences(payload);
      setProgram(result.program);
      setStage('ready');
    } catch (e) {
      setError(e.message);
      setStage('form');
    }
  };
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Tes préférences de course</Text>
        {stage === 'loading' || stage === 'preparing' ? (
          <>
            <ActivityIndicator />
            <Text style={styles.text}>
              {stage === 'preparing' ? 'Préparation de ton programme…' : 'Chargement…'}
            </Text>
          </>
        ) : stage === 'ready' ? (
          <>
            <Text style={styles.title}>Ton programme est prêt</Text>
            <Text style={styles.text}>Tes prochains jours de course :</Text>
            {program.map((date) => (
              <Text style={styles.text} key={date}>
                {new Date(`${date}T12:00:00Z`).toLocaleDateString('fr-FR')}
              </Text>
            ))}
            <BrandButton
              onPress={() =>
                route?.params?.onboarding
                  ? navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] })
                  : navigation.popTo('MainTabs', { screen: 'Home' })
              }
            >
              Accéder à mes séances
            </BrandButton>
          </>
        ) : stage === 'form' ? (
          <>
            <Text style={styles.text}>Jours disponibles</Text>
            <View style={styles.days}>
              {days.map((label, index) => (
                <Pressable
                  key={label}
                  accessibilityRole="checkbox"
                  accessibilityLabel={label}
                  accessibilityState={{ checked: values.days.includes(index) }}
                  onPress={() =>
                    setValues((v) => ({
                      ...v,
                      days: v.days.includes(index)
                        ? v.days.filter((day) => day !== index)
                        : [...v.days, index]
                    }))
                  }
                  style={[styles.day, values.days.includes(index) && styles.selected]}
                >
                  <Text style={styles.text}>{label}</Text>
                </Pressable>
              ))}
            </View>
            {[
              ['frequency', 'Séances par semaine'],
              ['duration', 'Durée souhaitée en minutes'],
              ['five_k', 'Chrono 5 km en minutes (facultatif)'],
              ['ten_k', 'Chrono 10 km en minutes (facultatif)']
            ].map(([key, label]) => (
              <TextField
                key={key}
                label={label}
                keyboardType="decimal-pad"
                value={values[key]}
                onChangeText={(value) => setValues((v) => ({ ...v, [key]: value }))}
              />
            ))}
            <BrandButton onPress={() => void save()}>Préparer mon programme</BrandButton>
          </>
        ) : (
          <BrandButton
            onPress={() => {
              setStage('loading');
              setError('');
              setAttempt((n) => n + 1);
            }}
          >
            Réessayer
          </BrandButton>
        )}
        {!!error && (
          <Text accessibilityRole="alert" style={styles.text}>
            {error}
          </Text>
        )}
        {!route?.params?.onboarding && (
          <BrandButton
            variant="ghost"
            disabled={stage === 'preparing'}
            onPress={() => navigation.goBack()}
          >
            Retour
          </BrandButton>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink },
  screen: { padding: spacing.xl, gap: spacing.lg },
  title: { ...type.figmaTitle, color: colors.figmaText },
  text: { ...type.body, color: colors.figmaText },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  day: { padding: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: colors.figmaBorder },
  selected: { backgroundColor: colors.rose }
});
