import { SessionRoute } from '../components/SessionRoute';
import { RaceGoal } from '../components/RaceGoal';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProgressOverview } from '../components/ProgressOverview';
import { SessionHistoryDetail } from '../components/SessionHistoryDetail';
import { BrandButton } from '../components/BrandButton';
import {
  getNotificationSettings,
  getSessionHistory,
  getStats,
  getWeeklyGoal,
  saveWeeklyGoal
} from '../services/userApi';
import { syncWeeklyGoalReminder } from '../services/weeklyGoalReminder';
import { colors, fonts, radius, spacing, type } from '../theme';
import { formatPace, intensityLabels, workoutTypeLabels } from '../utils/sessionFormat';

function formatDistance(value) {
  if (value == null) return '—';
  const distance = Math.round(Number(value || 0) * 10) / 10;
  return `${String(distance).replace('.', ',')} km`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date(value));
}

function formatDuration(value) {
  if (value == null) return '—';
  const minutes = Math.max(0, Math.round(Number(value || 0) / 60));

  return `${minutes} min`;
}

function StatCard({ label, value }) {
  return (
    <View accessibilityLabel={`${label} : ${value}`} accessible style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function WeeklyGoal({ goal, onSave }) {
  const [isEditing, setIsEditing] = useState(!goal);
  const [reminderEnabled, setReminderEnabled] = useState(goal?.reminder_enabled ?? false);
  const [targetType, setTargetType] = useState(goal?.target_type || 'sessions');
  const [targetValue, setTargetValue] = useState(goal ? String(goal.target_value) : '3');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [reminderError, setReminderError] = useState('');

  const startEditing = () => {
    setReminderEnabled(goal.reminder_enabled);
    setTargetType(goal.target_type);
    setTargetValue(String(goal.target_value));
    setIsEditing(true);
  };

  const targetLabel = targetType === 'sessions' ? 'séances' : 'km';
  const progress = goal
    ? Math.min(100, Math.round((goal.current_value / goal.target_value) * 100))
    : 0;

  const submit = async () => {
    const numericValue = Number(targetValue.replace(',', '.'));
    setSaveError('');
    setReminderError('');
    setSaving(true);
    try {
      const { goal: savedGoal } = await saveWeeklyGoal({
        reminder_enabled: reminderEnabled,
        target_type: targetType,
        target_value: numericValue
      });
      onSave(savedGoal);
      setIsEditing(false);
      try {
        let enabled = savedGoal.reminder_enabled;
        if (enabled) {
          const { settings } = await getNotificationSettings();
          enabled = settings.enabled && settings.workout_notifications;
          if (!enabled) {
            setReminderError('Active les notifications d’entraînement dans ton profil.');
          }
        }
        if (!(await syncWeeklyGoalReminder(enabled))) {
          setReminderError(
            'Autorise les notifications de Maïa sur cet appareil pour recevoir le rappel.'
          );
        }
      } catch {
        setReminderError('Le rappel n’a pas pu être mis à jour sur cet appareil.');
      }
    } catch (nextError) {
      setSaveError(nextError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.goalCard}>
      <View style={styles.goalHeading}>
        <View style={styles.goalHeadingText}>
          <Text style={styles.goalTitle}>Ton objectif de la semaine</Text>
        </View>
        {goal && !isEditing ? (
          <Pressable accessibilityRole="button" onPress={startEditing} style={styles.editAction}>
            <Text style={styles.goalEdit}>Ajuster</Text>
          </Pressable>
        ) : null}
      </View>

      {!isEditing && goal ? (
        <>
          <Text style={styles.goalValue}>
            {goal.current_value} / {goal.target_value}{' '}
            {goal.target_type === 'sessions' ? 'séances' : 'km'}
          </Text>
          <View accessibilityLabel={`Progression : ${progress}%`} style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.goalProgress}>{progress}% de ton objectif atteint</Text>
          {goal.reminder_enabled ? (
            <Text style={styles.goalReminder}>Rappel souhaité le vendredi à 18 h</Text>
          ) : null}
        </>
      ) : (
        <View style={styles.goalForm}>
          <Text style={styles.goalLabel}>Je veux viser</Text>
          <View style={styles.goalTypes}>
            {['sessions', 'distance'].map((type) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: targetType === type }}
                key={type}
                onPress={() => setTargetType(type)}
                style={[styles.goalType, targetType === type && styles.goalTypeActive]}
              >
                <Text
                  style={[styles.goalTypeText, targetType === type && styles.goalTypeTextActive]}
                >
                  {type === 'sessions' ? 'Séances' : 'Distance'}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            accessibilityLabel={`Nombre de ${targetLabel}`}
            keyboardType="decimal-pad"
            onChangeText={setTargetValue}
            style={styles.goalInput}
            value={targetValue}
          />
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: reminderEnabled }}
            onPress={() => setReminderEnabled((enabled) => !enabled)}
            style={styles.reminderRow}
          >
            <Text style={styles.reminderText}>Recevoir un rappel de mon objectif</Text>
            <Text style={styles.reminderState}>{reminderEnabled ? 'Activé' : 'Désactivé'}</Text>
          </Pressable>
          {saveError ? (
            <Text accessibilityLiveRegion="polite" style={styles.saveError}>
              {saveError}
            </Text>
          ) : null}
          <BrandButton disabled={saving} onPress={() => void submit()} variant="secondary">
            {saving ? 'Enregistrement…' : 'Enregistrer mon objectif'}
          </BrandButton>
        </View>
      )}
      {reminderError ? (
        <Text accessibilityLiveRegion="polite" style={styles.saveError}>
          {reminderError}
        </Text>
      ) : null}
    </View>
  );
}

export function StatsScreen({ navigation }) {
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [sessions, setSessions] = useState([]);
  const [stats, setStats] = useState(null);
  const [weeklyGoal, setWeeklyGoal] = useState(null);
  const [sortDirection, setSortDirection] = useState('desc');
  const [expandedSession, setExpandedSession] = useState(null);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const loadStats = useCallback(() => {
    let isActive = true;
    setError('');
    setIsLoading(true);
    setNotice(revision > 0 ? 'Séance supprimée.' : '');

    Promise.all([getStats(), getSessionHistory(), getWeeklyGoal()])
      .then(([nextStats, history, weeklyGoalResult]) => {
        if (isActive) {
          setStats(nextStats);
          setSessions(history.sessions);
          setHasMore(history.sessions.length === 50);
          setHistoryError('');
          setWeeklyGoal(weeklyGoalResult.goal);
        }
      })
      .catch((nextError) => {
        if (isActive) setError(nextError.message);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [revision]);

  useFocusEffect(loadStats);

  const loadMore = async () => {
    setLoadingMore(true);
    setHistoryError('');
    try {
      const history = await getSessionHistory(sessions.length);
      setSessions((current) => [
        ...current,
        ...history.sessions.filter((next) => !current.some((entry) => entry.id === next.id))
      ]);
      setHasMore(history.sessions.length === 50);
    } catch (failure) {
      setHistoryError(failure.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const sortedSessions = [...sessions].sort((first, second) => {
    const difference = new Date(second.start_time) - new Date(first.start_time);
    return sortDirection === 'desc' ? difference : -difference;
  });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.screen}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Tes progrès</Text>

        {isLoading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator color={colors.honey} />
            <Text style={styles.loadingText}>Mise à jour de tes statistiques…</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorCard}>
            <Text accessibilityLiveRegion="polite" style={styles.errorText}>
              {error}
            </Text>
            <BrandButton onPress={loadStats} variant="secondary">
              Réessayer
            </BrandButton>
          </View>
        ) : null}

        {notice ? (
          <Text accessibilityLiveRegion="polite" style={styles.loadingText}>
            {notice}
          </Text>
        ) : null}
        <ProgressOverview key={revision} />
        <RaceGoal key={`race-${revision}`} />
        {stats ? (
          <>
            <WeeklyGoal goal={weeklyGoal} onSave={setWeeklyGoal} />
            {stats.total_sessions === 0 && navigation ? (
              <BrandButton onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}>
                Lancer ma première séance
              </BrandButton>
            ) : null}
            <Text style={styles.historyTitle}>Tes statistiques</Text>
            <View style={styles.stats}>
              <StatCard label="Séances" value={String(stats.total_sessions)} />
              <StatCard label="Distance totale" value={formatDistance(stats.total_distance)} />
              <StatCard label="Distance moyenne" value={formatDistance(stats.average_distance)} />
            </View>
            <View style={styles.history}>
              <View style={styles.historyHeading}>
                <Text style={styles.historyTitle}>Tes séances</Text>
              </View>
              <View accessibilityLabel="Trier l'historique par date" style={styles.sortControls}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: sortDirection === 'desc' }}
                  onPress={() => setSortDirection('desc')}
                  style={[styles.sortButton, sortDirection === 'desc' && styles.sortButtonActive]}
                >
                  <Text
                    style={[styles.sortText, sortDirection === 'desc' && styles.sortTextActive]}
                  >
                    Récentes
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: sortDirection === 'asc' }}
                  onPress={() => setSortDirection('asc')}
                  style={[styles.sortButton, sortDirection === 'asc' && styles.sortButtonActive]}
                >
                  <Text style={[styles.sortText, sortDirection === 'asc' && styles.sortTextActive]}>
                    Anciennes
                  </Text>
                </Pressable>
              </View>

              {sortedSessions.length ? (
                <View style={styles.sessionList}>
                  {sortedSessions.map((session) => {
                    const expanded = expandedSession === session.id;
                    const selection = [
                      workoutTypeLabels[session.type],
                      intensityLabels[session.intensity]
                    ]
                      .filter(Boolean)
                      .join(' · ');
                    return (
                      <View key={session.id} style={styles.sessionCard}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`${formatDate(session.start_time)}, ${formatDuration(session.duration)}, ${session.status === 'completed' ? 'terminée' : 'en cours'}${selection ? `, ${selection}` : ''}`}

                          accessibilityState={{ expanded }}
                          onPress={() => setExpandedSession(expanded ? null : session.id)}
                          style={styles.sessionRow}
                        >
                          <View style={styles.sessionIdentity}>
                            <Text style={styles.sessionDate}>{formatDate(session.start_time)}</Text>
                            {!!selection && <Text style={styles.sessionType}>{selection}</Text>}
                            <Text style={styles.sessionType}>
                              {session.status === 'completed' ? 'Séance terminée' : 'En cours'}
                            </Text>
                          </View>
                          <View style={styles.sessionDetails}>
                            <Text style={styles.sessionDuration}>
                              {formatDistance(session.distance)}
                            </Text>
                            <Text style={styles.sessionType}>
                              {formatDuration(session.duration)} {expanded ? '⌃' : '⌄'}
                            </Text>
                          </View>
                        </Pressable>
                        {expanded ? (
                          <>
                            <View style={styles.sessionExpanded}>
                              <StatCard label="Distance" value={formatDistance(session.distance)} />
                              <StatCard label="Durée" value={formatDuration(session.duration)} />
                              <StatCard
                                label="Allure moyenne"
                                value={formatPace(session.average_pace)}
                              />
                            </View>
                            <SessionHistoryDetail
                              key={session.id}
                              session={session}
                              onDeleted={(id) => {
                                setSessions((current) =>
                                  current.filter((entry) => entry.id !== id)
                                );
                                setExpandedSession(null);
                                setStats(null);
                                setWeeklyGoal(null);
                                setNotice('Séance supprimée.');
                                setRevision((value) => value + 1);
                              }}
                            />
                          </>
                        ) : null}
                        {expanded && <SessionRoute sessionId={session.id} />}
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.emptyHistory}>
                  <Text style={styles.emptyHistoryText}>
                    Tes séances apparaîtront ici après ta première sortie.
                  </Text>
                </View>
              )}
              {historyError ? (
                <Text style={styles.saveError} accessibilityLiveRegion="polite">
                  {historyError}
                </Text>
              ) : null}
              {hasMore ? (
                <BrandButton
                  disabled={loadingMore || isLoading}
                  variant="ghost"
                  onPress={() => void loadMore()}
                >
                  {loadingMore ? 'Chargement…' : 'Voir plus de séances'}
                </BrandButton>
              ) : null}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { flexGrow: 1, gap: spacing.xl, padding: spacing.xl },
  title: { ...type.title, color: colors.figmaText },
  stats: { flexDirection: 'row', gap: spacing.sm },
  goalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    gap: spacing.md,
    padding: spacing.lg
  },
  goalHeading: { flexDirection: 'row', gap: spacing.md, justifyContent: 'space-between' },
  goalTitle: { ...type.subtitle, color: colors.white },
  goalHeadingText: { flex: 1 },
  editAction: { minHeight: 44, justifyContent: 'center' },
  goalEdit: { color: colors.honey, fontFamily: fonts.strong, fontSize: 14 },
  goalValue: { color: colors.figmaYellow, fontFamily: fonts.mediumHeading, fontSize: 34 },
  progressTrack: {
    backgroundColor: colors.ink,
    borderRadius: radius.sm,
    height: 10,
    overflow: 'hidden'
  },
  progressFill: { backgroundColor: colors.honey, borderRadius: radius.sm, height: '100%' },
  goalProgress: { color: colors.cream, fontFamily: fonts.body, fontSize: 14 },
  goalReminder: { color: colors.honey, fontFamily: fonts.strong, fontSize: 14 },
  goalForm: { gap: spacing.md },
  goalLabel: { color: colors.white, fontFamily: fonts.strong, fontSize: 15 },
  goalTypes: { flexDirection: 'row', gap: spacing.sm },
  goalType: {
    borderColor: colors.cream,
    borderRadius: radius.round,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: 'center'
  },
  goalTypeActive: { backgroundColor: colors.honey, borderColor: colors.honey },
  goalTypeText: { color: colors.cream, fontFamily: fonts.strong },
  goalTypeTextActive: { color: colors.ink },
  goalInput: {
    backgroundColor: colors.ink,
    borderColor: colors.figmaBorder,
    borderWidth: 1,
    borderRadius: radius.sm,
    color: colors.figmaText,
    ...type.figmaBody,
    minHeight: 54,
    padding: spacing.md
  },
  reminderRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  reminderText: {
    color: colors.cream,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20
  },
  reminderState: { color: colors.honey, fontFamily: fonts.strong, fontSize: 14 },
  saveError: { color: colors.rose, fontFamily: fonts.body, fontSize: 14 },
  history: { gap: spacing.md },
  historyHeading: { gap: spacing.xs },
  historyTitle: { ...type.subtitle, color: colors.white },
  sortControls: { flexDirection: 'row', gap: spacing.sm },
  sortButton: {
    borderColor: colors.cream,
    borderRadius: radius.round,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: 'center'
  },
  sortButtonActive: { backgroundColor: colors.figmaYellow, borderColor: colors.figmaYellow },
  sortText: { color: colors.cream, fontFamily: fonts.strong, fontSize: 14 },
  sortTextActive: { color: colors.ink },
  sessionList: { gap: spacing.sm },
  sessionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 44
  },
  sessionIdentity: { flex: 1, gap: spacing.xs },
  sessionExpanded: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: colors.figmaBorder,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    gap: spacing.xs
  },
  sessionDate: { color: colors.white, fontFamily: fonts.strong, fontSize: 16, lineHeight: 22 },
  sessionType: { color: colors.cream, fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  sessionDetails: { alignItems: 'flex-end', gap: spacing.xs },
  sessionDuration: { color: colors.honey, fontFamily: fonts.strong, fontSize: 15 },
  emptyHistory: {
    borderColor: colors.cream,
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: spacing.lg
  },
  emptyHistoryText: { color: colors.cream, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  statCard: { flex: 1, gap: spacing.xs },
  statValue: {
    color: colors.figmaYellow,
    fontFamily: fonts.mediumHeading,
    fontSize: 22,
    lineHeight: 28
  },
  statLabel: { ...type.figmaBody, color: colors.muted, fontSize: 12, lineHeight: 17 },
  loadingCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    gap: spacing.md,
    padding: spacing.xl
  },
  loadingText: { color: colors.cream, fontFamily: fonts.body, fontSize: 16, textAlign: 'center' },
  errorCard: {
    borderColor: colors.rose,
    borderRadius: radius.sm,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg
  },
  errorText: { color: colors.white, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 }
});
