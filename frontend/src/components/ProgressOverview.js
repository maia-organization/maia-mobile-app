import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { BrandButton } from './BrandButton';
import { getProgress } from '../services/userApi';
import { colors, spacing, type, radius } from '../theme';
import { formatPace } from '../utils/sessionFormat';

const distance = (value) =>
  `${Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} km`;
const date = (value, monthly = false) =>
  new Date(value).toLocaleDateString('fr-FR', {
    timeZone: 'UTC',
    ...(monthly ? { month: 'short' } : { day: 'numeric', month: 'short' })
  });

function Bars({ buckets, monthly = false, metric = 'total_distance' }) {
  const compact = buckets.length <= 8;
  const max = Math.max(1, ...buckets.map((bucket) => bucket[metric]));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator>
      <View style={styles.bars}>
        {buckets.map((bucket) => (
          <View
            key={bucket.start}
            accessible
            accessibilityLabel={`${date(bucket.start, monthly)} : ${distance(bucket.total_distance)}, ${bucket.total_sessions} séances`}
            style={[styles.column, compact && { width: 28 }]}
          >
            <Text style={styles.caption}>{Number(bucket[metric].toFixed(1))}</Text>
            <View style={styles.track}>
              <View style={[styles.bar, { height: `${(bucket[metric] / max) * 100}%` }]} />
            </View>
            <Text style={[styles.caption, compact && { fontSize: 10 }]}>
              {date(bucket.start, monthly)}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export function ProgressOverview() {
  const [selection, setSelection] = useState({ period: 'week' });
  const period = selection.period;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const loadProgress = useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    getProgress(selection.period)
      .then((result) => {
        if (active) setData(result);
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
  }, [selection]);
  useFocusEffect(loadProgress);

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Ton évolution</Text>
      <View style={styles.periods}>
        {[
          ['week', 'Semaine'],
          ['month', 'Mois'],
          ['year', 'Année']
        ].map(([value, label]) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: period === value }}
            onPress={() => setSelection({ period: value })}
            style={[styles.period, period === value && styles.selected]}
          >
            <Text style={[styles.text, period === value && { color: colors.ink }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {loading ? (
        <ActivityIndicator accessibilityLabel="Chargement des progrès" color={colors.honey} />
      ) : error ? (
        <>
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
          <BrandButton variant="ghost" onPress={() => setSelection((current) => ({ ...current }))}>
            Réessayer les progrès
          </BrandButton>
        </>
      ) : data ? (
        <>
          <Text style={styles.text}>
            Distance par {period === 'year' ? 'mois' : 'jour'} · calendrier UTC
          </Text>
          <Text style={styles.text}>
            {data.current.total_sessions} séances · {distance(data.current.total_distance)}
          </Text>
          {!data.current.total_sessions ? (
            <Text style={styles.caption}>Aucune séance terminée sur cette période.</Text>
          ) : null}
          <Bars buckets={data.buckets} monthly={period === 'year'} />
          <Text style={styles.caption}>
            Comparaison avec la période calendaire précédente complète ; la période actuelle peut
            être en cours.
          </Text>
          <Text style={styles.text}>
            {data.distance_change === null
              ? 'Encore trop peu de séances pour comparer les deux périodes.'
              : `${data.distance_change > 0 ? '+' : ''}${distance(data.distance_change)} par rapport à la période précédente.`}
          </Text>
          <Text style={styles.heading}>Ta régularité</Text>
          <Text style={styles.text}>
            {data.regularity.filter((week) => week.total_sessions > 0).length} semaines actives sur
            les 8 dernières (semaine en cours incluse)
          </Text>
          <Text style={styles.caption}>Séances par semaine</Text>
          <Bars buckets={data.regularity} metric="total_sessions" />
          <Text style={styles.heading}>Tes records</Text>
          <Text style={styles.caption}>
            Toutes tes séances terminées. L’allure compare des sorties de distances différentes.
          </Text>
          {[
            ['longest_distance', 'Plus longue distance', distance],
            ['longest_duration', 'Plus longue durée', (value) => `${Math.round(value / 60)} min`],
            ['fastest_average_pace', 'Meilleure allure moyenne', formatPace]
          ].map(([key, label, format]) => (
            <Text key={key} style={styles.text}>
              {label} :{' '}
              {data.records[key]
                ? `${format(data.records[key].value)} · ${new Date(data.records[key].date).toLocaleDateString('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })}`
                : 'Pas encore de mesure disponible'}
            </Text>
          ))}
          <Text style={styles.caption}>
            Les tendances par phase ne sont pas disponibles : le cycle au moment des sorties n’a pas
            été enregistré.
          </Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md
  },
  heading: { ...type.subtitle, color: colors.white },
  text: { ...type.figmaBody, color: colors.cream },
  caption: { ...type.figmaBody, fontSize: 12, color: colors.muted },
  error: { ...type.figmaBody, color: colors.rose },
  periods: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  period: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: colors.honey
  },
  selected: { backgroundColor: colors.honey },
  bars: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' },
  column: { width: 52, gap: spacing.xs, alignItems: 'center' },
  track: { height: 80, width: 18, backgroundColor: colors.ink, justifyContent: 'flex-end' },
  bar: { backgroundColor: colors.honey, width: '100%' }
});
