import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandButton } from './BrandButton';
import { TextField } from './TextField';
import { deleteRaceGoal, getRaceGoal, saveRaceGoal } from '../services/userApi';
import { colors, spacing, type } from '../theme';
import { formatDuration } from '../utils/sessionFormat';

const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export function RaceGoal() {
  const [goal, setGoal] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [name, setName] = useState('');
  const [distance, setDistance] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [available, setAvailable] = useState([2, 4, 7]);
  useEffect(() => {
    let active = true;
    getRaceGoal()
      .then((result) => {
        if (active) {
          setGoal(result.goal);
          setError('');
        }
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  const edit = () => {
    setName(goal?.name || '');
    setDistance(goal ? String(goal.distance) : '');
    setDate(goal?.race_date || '');
    setTime(goal?.target_time ? String(goal.target_time / 60) : '');
    setAvailable(goal?.available_days || [2, 4, 7]);
    setError('');
    setEditing(true);
  };
  const save = async () => {
    const km = Number(distance.replace(',', '.'));
    const seconds = time.trim() ? Math.round(Number(time.replace(',', '.')) * 60) : null;
    if (
      !name.trim() ||
      !Number.isFinite(km) ||
      km < 1 ||
      km > 100 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !available.length ||
      (seconds !== null && (!Number.isFinite(seconds) || seconds <= 0))
    ) {
      setError(
        'Renseigne une course, une distance entre 1 et 100 km, une date AAAA-MM-JJ et au moins un jour disponible. Le temps facultatif doit être positif.'
      );
      return;
    }
    setSaving(true);
    setError('');
    try {
      const result = await saveRaceGoal({
        name: name.trim(),
        distance: km,
        race_date: date,
        target_time: seconds,
        available_days: available
      });
      setGoal(result.goal);
      setEditing(false);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    setSaving(true);
    setError('');
    try {
      await deleteRaceGoal();
      setGoal(null);
      setConfirming(false);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Ton objectif de course</Text>
      {loading ? (
        <ActivityIndicator
          accessibilityLabel="Chargement de l’objectif de course"
          color={colors.honey}
        />
      ) : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      {!loading && !editing && error ? (
        <BrandButton
          variant="ghost"
          onPress={() => {
            setLoading(true);
            setRevision((value) => value + 1);
          }}
        >
          Réessayer l’objectif de course
        </BrandButton>
      ) : null}
      {!loading && editing ? (
        <>
          <TextField
            label="Course cible"
            value={name}
            onChangeText={setName}
            maxLength={128}
            editable={!saving}
          />
          <TextField
            label="Distance cible (km)"
            value={distance}
            onChangeText={setDistance}
            keyboardType="decimal-pad"
            editable={!saving}
          />
          <TextField
            label="Date de course (AAAA-MM-JJ)"
            value={date}
            onChangeText={setDate}
            placeholder="2027-06-20"
            autoCapitalize="none"
            editable={!saving}
          />
          <TextField
            label="Temps cible en minutes (facultatif)"
            value={time}
            onChangeText={setTime}
            keyboardType="decimal-pad"
            editable={!saving}
          />
          <Text style={styles.text}>Tes jours disponibles</Text>
          <View style={styles.days}>
            {days.map((day, index) => (
              <Pressable
                key={day}
                disabled={saving}
                accessibilityRole="button"
                style={[styles.day, available.includes(index + 1) && styles.selected]}
                accessibilityLabel={day}
                accessibilityState={{ selected: available.includes(index + 1) }}
                onPress={() =>
                  setAvailable((values) =>
                    values.includes(index + 1)
                      ? values.filter((value) => value !== index + 1)
                      : [...values, index + 1].sort((a, b) => a - b)
                  )
                }
              >
                <Text style={styles.text}>{day}</Text>
              </Pressable>
            ))}
          </View>
          <BrandButton disabled={saving} onPress={() => void save()}>
            {saving ? 'Enregistrement…' : 'Enregistrer la course'}
          </BrandButton>
          <BrandButton
            disabled={saving}
            variant="ghost"
            onPress={() => {
              setEditing(false);
              setError('');
            }}
          >
            Annuler la course
          </BrandButton>
        </>
      ) : !loading && goal ? (
        <>
          <Text style={styles.text}>
            {goal.name} · {goal.distance} km · {goal.race_date}
          </Text>
          {goal.target_time ? (
            <Text style={styles.text}>Temps souhaité : {formatDuration(goal.target_time)}</Text>
          ) : null}
          <Text style={styles.text}>
            Jours : {goal.available_days.map((day) => days[day - 1]).join(', ')}
          </Text>
          <Text style={styles.text}>
            {goal.plan.progress_percent}% du calendrier de préparation écoulé ·{' '}
            {goal.plan.completed_sessions} séances réalisées · {goal.plan.planned_sessions} créneaux
            prévus
          </Text>
          <Text style={styles.text}>{goal.plan.explanation}</Text>
          <Text style={styles.text}>
            {goal.plan.estimate_seconds != null
              ? `Temps estimé : ${formatDuration(goal.plan.estimate_seconds)}. `
              : ''}
            {goal.plan.estimate_explanation}
          </Text>
          {['Fondations', 'Progression', 'Allègement'].map((stage) => {
            const workouts = goal.plan.workouts.filter((workout) => workout.stage === stage);
            return workouts.length ? (
              <Text key={stage} style={styles.text}>
                {stage} · {workouts[0].date} au {workouts[workouts.length - 1].date} ·{' '}
                {workouts.length} sorties
              </Text>
            ) : null;
          })}
          <Text style={styles.title}>Prochaines sorties</Text>
          {goal.plan.workouts
            .filter((workout) => workout.date >= new Date().toISOString().slice(0, 10))
            .slice(0, 7)
            .map((workout) => (
              <Text key={workout.date} style={styles.text}>
                {workout.date} · {workout.stage} · {workout.distance} km
              </Text>
            ))}
          <BrandButton disabled={saving} variant="ghost" onPress={edit}>
            Modifier la course
          </BrandButton>
          {confirming ? (
            <>
              <Text style={styles.text}>
                Retirer cet objectif et son plan ? Ton objectif hebdomadaire est conservé.
              </Text>
              <BrandButton disabled={saving} onPress={() => void remove()}>
                Confirmer le retrait
              </BrandButton>
              <BrandButton disabled={saving} variant="ghost" onPress={() => setConfirming(false)}>
                Annuler le retrait
              </BrandButton>
            </>
          ) : (
            <BrandButton variant="ghost" onPress={() => setConfirming(true)}>
              Retirer la course
            </BrandButton>
          )}
        </>
      ) : !loading && !error ? (
        <BrandButton onPress={edit}>Définir une course</BrandButton>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 24, padding: spacing.lg, gap: spacing.md },
  title: { ...type.subtitle, color: colors.cream },
  text: { ...type.figmaBody, color: colors.cream },
  error: { ...type.figmaBody, color: colors.rose },
  day: { padding: spacing.sm, borderWidth: 1, borderColor: colors.muted, borderRadius: 12 },
  selected: { backgroundColor: colors.honeySoft },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }
});
