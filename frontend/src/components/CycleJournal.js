import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { BrandButton } from './BrandButton';
import { TextField } from './TextField';
import { colors, spacing, type } from '../theme';
import { getCycleContext, removeMood, saveMood, updateCycleContext } from '../services/userApi';
import { isValidIsoDate } from '../utils/validation';

const moods = ['Très mal', 'Mal', 'Neutre', 'Bien', 'Très bien'];
const moodIcons = ['😞', '🙁', '😐', '🙂', '😄'];
const regularities = [
  { value: 'regular', label: 'Régulier' },
  { value: 'irregular', label: 'Irrégulier' },
  { value: 'unsure', label: 'Je ne sais pas' }
];
const today = () => new Date().toISOString().slice(0, 10);
const dateLabel = (date) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC' });

export function CycleJournal({ onContextChange }) {
  const [context, setContext] = useState(null);
  const [period, setPeriod] = useState('');
  const [regularity, setRegularity] = useState(null);
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [confirmWithdrawal, setConfirmWithdrawal] = useState(false);
  const [showCharacteristics, setShowCharacteristics] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [success, setSuccess] = useState('');

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    getCycleContext()
      .then((next) => {
        if (!active) return;
        setContext(next);
        setPeriod(next.period_length === null ? '' : String(next.period_length));
        setRegularity(next.regularity);
      })
      .catch((failure) => {
        if (active) {
          setContext(null);
          setError(failure.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useFocusEffect(load);

  const run = async (action) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  const saveContext = (consent) => {
    const enabled = consent ?? true;
    const periodLength = period === '' ? null : Number(period);
    if (
      enabled &&
      periodLength !== null &&
      (!Number.isInteger(periodLength) || periodLength < 1 || periodLength > 10)
    ) {
      setError('Indique une durée de règles entre 1 et 10 jours ou laisse le champ vide.');
      return;
    }
    return run(async () => {
      const next = await updateCycleContext({
        ...(consent === undefined ? {} : { consent }),
        period_length: enabled ? periodLength : null,
        regularity: enabled ? regularity : null
      });
      setContext((previous) => ({ ...next, entries: enabled ? (previous?.entries ?? []) : [] }));
      setPeriod(next.period_length === null ? '' : String(next.period_length));
      setRegularity(next.regularity);
      setConfirmWithdrawal(false);
      setSuccess(
        enabled ? 'Informations enregistrées.' : 'Suivi personnel désactivé et données retirées.'
      );
      await onContextChange();
    });
  };

  const chooseMood = (mood) => {
    if (!isValidIsoDate(date)) {
      setError('Choisis une date valide, aujourd’hui ou passée.');
      return;
    }
    return run(async () => {
      const entry = await saveMood(date, mood);
      setContext((previous) => ({
        ...previous,
        entries: [
          entry,
          ...(previous?.entries ?? []).filter((item) => item.date !== entry.date)
        ].sort((a, b) => b.date.localeCompare(a.date))
      }));
      setSuccess('Humeur enregistrée.');
    });
  };

  const deleteMood = (entryDate) =>
    run(async () => {
      await removeMood(entryDate);
      setContext((previous) => ({
        ...previous,
        entries: (previous?.entries ?? []).filter((item) => item.date !== entryDate)
      }));
      setSuccess('Humeur retirée.');
    });

  const selected = context?.entries.find((entry) => entry.date === date);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Mon suivi personnel</Text>
      {loading ? <ActivityIndicator color={colors.honey} /> : null}
      {!loading && !context ? (
        <BrandButton variant="ghost" onPress={load}>
          Réessayer le suivi
        </BrandButton>
      ) : null}
      {!loading && context && !context.consent ? (
        <>
          <Text style={styles.text}>
            Si tu le souhaites, Maïa peut enregistrer tes caractéristiques de cycle et ton humeur
            pour ton suivi personnel et affiner tes projections. Ces données restent privées. Tu
            peux retirer ton accord et les effacer à tout moment.
          </Text>
          <BrandButton disabled={busy} onPress={() => saveContext(true)}>
            J’accepte ce suivi facultatif
          </BrandButton>
        </>
      ) : null}
      {!loading && context?.consent ? (
        <>
          <Text style={styles.subtitle}>Comment te sens-tu ?</Text>
          <TextField
            label="Date de l’humeur"
            value={date}
            onChangeText={setDate}
            maxLength={10}
            placeholder="AAAA-MM-JJ"
            variant="figma"
            editable={!busy}
          />
          <View style={styles.options}>
            {moods.map((label, index) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: selected?.mood === index + 1, disabled: busy }}
                disabled={busy}
                onPress={() => chooseMood(index + 1)}
                style={[styles.mood, selected?.mood === index + 1 && styles.selected]}
              >
                <Text style={styles.emoji}>{moodIcons[index]}</Text>
                <Text style={styles.moodLabel}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <BrandButton variant="ghost" compact onPress={() => setShowHistory((value) => !value)}>
            {showHistory ? 'Masquer mon journal' : 'Voir mon journal'}
          </BrandButton>
          {showHistory ? (
            <MoodHistory
              entries={context.entries}
              busy={busy}
              onEdit={setDate}
              onRemove={deleteMood}
            />
          ) : null}
          <BrandButton variant="ghost" onPress={() => setShowCharacteristics((value) => !value)}>
            {showCharacteristics ? 'Masquer les caractéristiques' : 'Préciser mon cycle'}
          </BrandButton>
          {showCharacteristics ? (
            <>
              <TextField
                label="Durée habituelle des règles (facultatif)"
                value={period}
                onChangeText={setPeriod}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="Nombre de jours"
                variant="figma"
                editable={!busy}
              />
              <Text style={styles.subtitle}>Régularité (facultatif)</Text>
              <View style={styles.options}>
                {regularities.map(({ value, label }) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityState={{ selected: regularity === value, disabled: busy }}
                    disabled={busy}
                    onPress={() => setRegularity(regularity === value ? null : value)}
                    style={[styles.regularity, regularity === value && styles.selected]}
                  >
                    <Text style={styles.text}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              <BrandButton disabled={busy} onPress={() => saveContext()}>
                Enregistrer les caractéristiques
              </BrandButton>
            </>
          ) : null}
          {confirmWithdrawal ? (
            <>
              <Text style={styles.text}>
                Retirer ton accord effacera tes caractéristiques facultatives et toutes les humeurs
                enregistrées.
              </Text>
              <BrandButton disabled={busy} onPress={() => saveContext(false)}>
                Confirmer le retrait
              </BrandButton>
              <BrandButton
                disabled={busy}
                variant="ghost"
                onPress={() => setConfirmWithdrawal(false)}
              >
                Annuler
              </BrandButton>
            </>
          ) : (
            <BrandButton variant="ghost" disabled={busy} onPress={() => setConfirmWithdrawal(true)}>
              Retirer mon accord
            </BrandButton>
          )}
        </>
      ) : null}
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
      {success ? (
        <Text accessibilityLiveRegion="polite" style={styles.text}>
          {success}
        </Text>
      ) : null}
    </View>
  );
}

function MoodHistory({ entries, busy, onEdit, onRemove }) {
  if (!entries.length) return <Text style={styles.text}>Aucune humeur enregistrée.</Text>;

  return entries.map((entry) => (
    <View style={styles.historyRow} key={entry.date}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Modifier mon humeur du ${dateLabel(entry.date)}`}
        disabled={busy}
        onPress={() => onEdit(entry.date)}
        style={styles.historyEntry}
      >
        <Text style={styles.text}>{dateLabel(entry.date)}</Text>
        <Text style={styles.text}>
          {moodIcons[entry.mood - 1]} {moods[entry.mood - 1]}
        </Text>
      </Pressable>
      <BrandButton
        compact
        disabled={busy}
        variant="ghost"
        accessibilityLabel={`Retirer mon humeur du ${dateLabel(entry.date)}`}
        onPress={() => onRemove(entry.date)}
      >
        Retirer
      </BrandButton>
    </View>
  ));
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderColor: colors.figmaBorder,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md
  },
  title: { ...type.subtitle, color: colors.figmaText },
  subtitle: { ...type.figmaBody, color: colors.figmaText },
  text: { ...type.figmaBody, color: colors.figmaText },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  mood: {
    flex: 1,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    paddingVertical: spacing.sm
  },
  selected: { borderColor: colors.figmaYellow, backgroundColor: colors.honeySoft },
  moodLabel: { color: colors.figmaText, fontSize: 11, textAlign: 'center' },
  emoji: { fontSize: 23 },
  regularity: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    padding: spacing.sm
  },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  historyEntry: { flex: 1, minHeight: 44 },
  error: { ...type.figmaBody, color: colors.roseLight }
});
