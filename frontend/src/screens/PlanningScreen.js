import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { CalendarGrid } from '../components/CalendarGrid';
import {
  createPlannedWorkout,
  deletePlannedWorkout,
  getPlanning,
  updatePlannedWorkout,
  movePlannedWorkout
} from '../services/userApi';
import { colors, cyclePhaseColors, fonts, radius, spacing, type } from '../theme';

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const choices = [
  { label: 'Douce', type: 'gentle' },
  { label: 'Progressive', type: 'progressive' },
  { label: 'Dynamique', type: 'dynamic' }
];

function toDate(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

const modes = [
  { label: 'Mois', value: 'month' },
  { label: 'Semaine', value: 'week' },
  { label: 'Jour', value: 'day' }
];
const fullDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeZone: 'UTC' });
const monthLabel = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC'
});
const shortDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC'
});

function addDays(date, count) {
  return formatDate(new Date(toDate(date).getTime() + count * DAY_IN_MS));
}

function mondayFor(date) {
  return addDays(date, -((toDate(date).getUTCDay() + 6) % 7));
}

function periodFor(date, mode) {
  if (mode === 'day') return { start: date, end: date };
  if (mode === 'week') {
    const start = mondayFor(date);
    return { start, end: addDays(start, 6) };
  }
  const month = toDate(date);
  const start = formatDate(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1)));
  const end = formatDate(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)));
  return { start, end };
}

async function fetchSessions(start, end) {
  const weeks = [];
  for (let week = mondayFor(start); week <= end; week = addDays(week, 7)) weeks.push(week);
  const results = await Promise.all(weeks.map(getPlanning));
  const sessions = results.flatMap(({ sessions }) => sessions);
  sessions.suggestedDates = results.flatMap((result) => result.suggested_dates || []);
  return sessions;
}

export function PlanningScreen() {
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedType, setSelectedType] = useState('progressive');
  const [mode, setMode] = useState('month');
  const [selectedDate, setSelectedDate] = useState(() => formatDate(new Date()));
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [custom, setCustom] = useState({});
  const { start, end } = periodFor(selectedDate, mode);
  const today = formatDate(new Date());

  const loadPlanning = useCallback(() => {
    let active = true;
    setIsLoading(true);
    setError('');
    fetchSessions(start, end)
      .then((result) => active && setSessions(result))
      .catch((nextError) => active && setError(nextError.message))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [start, end]);

  useFocusEffect(loadPlanning);

  const refresh = async () => {
    setIsLoading(true);
    setError('');
    try {
      setSessions(await fetchSessions(start, end));
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsLoading(false);
    }
  };

  const addWorkout = async () => {
    if (isSaving || selectedDate < today) return;
    setIsSaving(true);
    try {
      const payload = { planned_date: selectedDate, type: selectedType, ...custom };
      if (payload.duration !== undefined) payload.duration = Number(payload.duration);
      if (editingId) await updatePlannedWorkout(editingId, payload);
      else await createPlannedWorkout(payload);
      setEditingId(null);
      setCustom({});
      setShowForm(false);
      await refresh();
    } catch (nextError) {
      Alert.alert('Impossible de planifier la séance', nextError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const updateWorkout = async (action, failureTitle) => {
    setIsSaving(true);
    try {
      await action();
      await refresh();
    } catch (nextError) {
      Alert.alert(failureTitle, nextError.message);
    } finally {
      setIsSaving(false);
    }
  };

  const manageWorkout = (workout) => {
    const tomorrow = addDays(workout.date, 1);
    Alert.alert(workout.title, 'Déplace ou retire cette séance de ton planning.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Personnaliser',
        onPress: () => {
          setEditingId(workout.id);
          setCustom({
            title: workout.title,
            description: workout.description || '',
            objectives: workout.objectives || '',
            duration: String(workout.duration)
          });
          setShowForm(true);
        }
      },
      {
        text: 'Déplacer à demain',
        onPress: () =>
          void updateWorkout(
            () => movePlannedWorkout(workout.id, tomorrow),
            'Impossible de déplacer la séance'
          )
      },
      {
        style: 'destructive',
        text: 'Retirer',
        onPress: () =>
          void updateWorkout(
            () => deletePlannedWorkout(workout.id),
            'Impossible de retirer la séance'
          )
      }
    ]);
  };

  const selectDate = (date) => {
    setSelectedDate(date);
    setShowForm(false);
  };
  const changePeriod = (offset) => {
    if (mode === 'month') {
      const current = toDate(start);
      selectDate(
        formatDate(new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + offset, 1)))
      );
    } else {
      selectDate(
        addDays(mode === 'week' ? start : selectedDate, offset * (mode === 'week' ? 7 : 1))
      );
    }
  };

  const workouts = new Map((isLoading ? [] : sessions).map((session) => [session.date, session]));
  const days = Array.from({ length: (toDate(end) - toDate(start)) / DAY_IN_MS + 1 }, (_, index) => {
    const isoDate = addDays(start, index);
    const workout = workouts.get(isoDate);
    return {
      date: toDate(isoDate),
      isoDate,
      color: workout ? cyclePhaseColors[workout.phase] || colors.figmaYellow : undefined,
      accessibilityLabel: `${fullDate.format(toDate(isoDate))}${isoDate === today ? ', aujourd’hui' : ''}${workout ? `, ${workout.title}` : ''}`
    };
  });
  const workout = workouts.get(selectedDate);
  const periodLabel =
    mode === 'day'
      ? fullDate.format(toDate(selectedDate))
      : mode === 'week'
        ? `${shortDate.format(toDate(start))} – ${shortDate.format(toDate(end))}`
        : monthLabel.format(toDate(start));
  const periodName = mode === 'month' ? 'Mois' : mode === 'week' ? 'Semaine' : 'Jour';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Ton planning</Text>
        <View accessibilityRole="radiogroup" style={styles.choices}>
          {modes.map(({ label, value }) => (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected: mode === value, disabled: isSaving }}
              disabled={isSaving}
              onPress={() => {
                setMode(value);
                setShowForm(false);
              }}
              style={[styles.choice, mode === value && styles.choiceActive]}
            >
              <Text style={[styles.choiceText, mode === value && styles.choiceTextActive]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.periodHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${periodName} précédent${mode === 'week' ? 'e' : ''}`}
            disabled={isSaving}
            onPress={() => changePeriod(-1)}
            style={styles.arrow}
          >
            <Text style={styles.arrowText}>‹</Text>
          </Pressable>
          <Text style={styles.periodLabel}>{periodLabel}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${periodName} suivant${mode === 'week' ? 'e' : ''}`}
            disabled={isSaving}
            onPress={() => changePeriod(1)}
            style={styles.arrow}
          >
            <Text style={styles.arrowText}>›</Text>
          </Pressable>
        </View>
        {mode !== 'day' && (
          <CalendarGrid
            days={days}
            selectedDate={selectedDate}
            onSelect={isSaving ? undefined : selectDate}
          />
        )}
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={() => selectDate(today)}
          style={styles.todayLink}
        >
          <Text style={styles.link}>Aujourd’hui</Text>
        </Pressable>
        {isLoading ? <ActivityIndicator color={colors.honey} /> : null}
        {error ? (
          <View style={styles.error}>
            <Text accessibilityLiveRegion="polite" style={styles.errorText}>
              {error}
            </Text>
            <BrandButton onPress={() => void refresh()} variant="ghost">
              Réessayer
            </BrandButton>
          </View>
        ) : null}
        {!isLoading && !error && (
          <View style={styles.day}>
            <Text style={styles.dayLabel}>{fullDate.format(toDate(selectedDate))}</Text>
            {sessions.suggestedDates?.includes(selectedDate) && (
              <Text style={styles.details}>
                Jour de course conseillé selon tes disponibilités et ta fréquence.
              </Text>
            )}
            {workout && !showForm ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Modifier ${workout.title}`}
                disabled={isSaving}
                onPress={() => manageWorkout(workout)}
                style={styles.workout}
              >
                <View
                  style={[
                    styles.workoutMarker,
                    { backgroundColor: cyclePhaseColors[workout.phase] || colors.figmaYellow }
                  ]}
                />
                <View style={styles.workoutBody}>
                  <Text style={styles.workoutTitle}>{workout.title}</Text>
                  {!!workout.description && (
                    <Text style={styles.details}>{workout.description}</Text>
                  )}
                  {!!workout.objectives && <Text style={styles.details}>{workout.objectives}</Text>}
                  <Text style={styles.details}>
                    {workout.duration} min · {workout.phase_label || workout.intensity}
                  </Text>
                </View>
                <Text style={styles.arrowText}>›</Text>
              </Pressable>
            ) : showForm ? (
              <View style={styles.form}>
                {['title', 'description', 'objectives', 'duration'].map((field) => (
                  <TextInput
                    key={field}
                    accessibilityLabel={
                      {
                        title: 'Titre',
                        description: 'Description',
                        objectives: 'Objectifs',
                        duration: 'Durée en minutes'
                      }[field]
                    }
                    placeholder={
                      {
                        title: 'Titre (facultatif)',
                        description: 'Description',
                        objectives: 'Objectifs',
                        duration: 'Durée en minutes'
                      }[field]
                    }
                    value={custom[field] ?? ''}
                    editable={!isSaving}
                    style={styles.choice}
                    keyboardType={field === 'duration' ? 'number-pad' : 'default'}
                    onChangeText={(value) =>
                      setCustom((current) => ({ ...current, [field]: value }))
                    }
                  />
                ))}
                <View style={styles.choices}>
                  {[
                    ['low', 'Douce'],
                    ['moderate', 'Modérée'],
                    ['high', 'Élevée']
                  ].map(([value, label]) => (
                    <Pressable
                      key={value}
                      accessibilityRole="radio"
                      accessibilityLabel={`Intensité ${label}`}
                      accessibilityState={{ selected: custom.intensity === value }}
                      disabled={isSaving}
                      onPress={() => setCustom((current) => ({ ...current, intensity: value }))}
                      style={[styles.choice, custom.intensity === value && styles.choiceActive]}
                    >
                      <Text>{label}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={styles.workoutTitle}>Type de séance</Text>
                <View accessibilityRole="radiogroup" style={styles.choices}>
                  {choices.map((choice) => (
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{
                        selected: selectedType === choice.type,
                        disabled: isSaving
                      }}
                      disabled={isSaving}
                      key={choice.type}
                      onPress={() => setSelectedType(choice.type)}
                      style={[styles.choice, selectedType === choice.type && styles.choiceActive]}
                    >
                      <Text
                        style={[
                          styles.choiceText,
                          selectedType === choice.type && styles.choiceTextActive
                        ]}
                      >
                        {choice.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
                <BrandButton
                  disabled={isSaving}
                  onPress={() => void addWorkout()}
                  variant="figmaPrimary"
                >
                  {isSaving ? 'Enregistrement…' : 'Planifier la séance'}
                </BrandButton>
                <BrandButton disabled={isSaving} onPress={() => setShowForm(false)} variant="ghost">
                  Annuler
                </BrandButton>
              </View>
            ) : (
              <>
                <Text style={styles.details}>Aucune séance planifiée</Text>
                {selectedDate >= today && (
                  <BrandButton
                    disabled={isSaving}
                    onPress={() => {
                      setCustom({});
                      setEditingId(null);
                      setShowForm(true);
                    }}
                    variant="figmaPrimary"
                  >
                    + Ajouter une séance
                  </BrandButton>
                )}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.lg, padding: spacing.xl },
  title: { ...type.title, color: colors.figmaText },
  periodHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  periodLabel: {
    ...type.body,
    color: colors.figmaText,
    fontFamily: fonts.strong,
    flex: 1,
    textAlign: 'center',
    textTransform: 'capitalize'
  },
  arrow: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: colors.figmaYellow, fontSize: 28 },
  choices: { flexDirection: 'row', gap: spacing.xs },
  choice: {
    backgroundColor: colors.surface,
    borderRadius: radius.round,
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.figmaBorder
  },
  choiceActive: { backgroundColor: colors.figmaYellow, borderColor: colors.figmaYellow },
  choiceText: {
    ...type.body,
    color: colors.figmaText,
    fontFamily: fonts.strong,
    textAlign: 'center',
    fontSize: 12
  },
  choiceTextActive: { color: colors.ink },
  todayLink: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
  link: { ...type.body, color: colors.figmaYellow },
  day: {
    borderTopWidth: 1,
    borderColor: colors.figmaBorder,
    gap: spacing.md,
    paddingTop: spacing.lg
  },
  dayLabel: { ...type.subtitle, color: colors.figmaText, textTransform: 'capitalize' },
  workout: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    gap: spacing.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center'
  },
  workoutMarker: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  workoutBody: { flex: 1, gap: spacing.xs },
  workoutTitle: { ...type.body, color: colors.white, fontFamily: fonts.strong, fontSize: 16 },
  details: { ...type.body, color: colors.muted },
  form: { gap: spacing.md },
  error: { gap: spacing.sm },
  errorText: { ...type.body, color: colors.roseLight }
});
