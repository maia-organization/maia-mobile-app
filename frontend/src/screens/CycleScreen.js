import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { CycleCalendar, CycleRing } from '../components/CycleOverview';
import { CycleSettingsForm } from '../components/CycleSettingsForm';
import { CycleJournal } from '../components/CycleJournal';
import { CycleTimeline } from '../components/CycleTimeline';
import { getCycleView, updateCycle } from '../services/userApi';
import { colors, spacing, type } from '../theme';
import { isNumberInRange, isValidIsoDate } from '../utils/validation';

export function CycleScreen({ navigation }) {
  const [cycle, setCycle] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [cycleStartDate, setCycleStartDate] = useState('');
  const [cycleLength, setCycleLength] = useState('28');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const cycleLengthValue = Number(cycleLength);
  const isValid =
    isValidIsoDate(cycleStartDate) &&
    Number.isInteger(cycleLengthValue) &&
    isNumberInRange(cycleLengthValue, 21, 40);

  const loadCycle = useCallback(() => {
    let isActive = true;
    setError('');
    setIsLoading(true);

    getCycleView()
      .then((nextCycle) => {
        if (!isActive) return;
        setCycle(nextCycle);
        setCycleStartDate(nextCycle.cycle_start_date);
        setCycleLength(String(nextCycle.cycle_length));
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
  }, []);

  useFocusEffect(loadCycle);

  const updateField = (setter) => (value) => {
    setter(value);
    setError('');
    setSuccess('');
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');

    if (!isValid) {
      setShowValidation(true);
      setError('Vérifie les informations de ton cycle.');
      return;
    }

    setIsSaving(true);
    try {
      const nextCycle = await updateCycle({
        cycle_length: cycleLengthValue,
        cycle_start_date: cycleStartDate
      });
      setCycle(nextCycle);
      setCycleStartDate(nextCycle.cycle_start_date);
      setCycleLength(String(nextCycle.cycle_length));
      setShowValidation(false);
      setSuccess('Cycle mis à jour. Tes prochaines séances s’adapteront à cette phase.');
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <View style={styles.loading}>
          <ActivityIndicator color={colors.honey} />
        </View>
      </SafeAreaView>
    );
  }

  if (error && !cycle) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <View style={styles.errorScreen}>
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
          <BrandButton onPress={loadCycle} variant="secondary">
            Réessayer
          </BrandButton>
          <BrandButton onPress={() => navigation.navigate('CycleEducation')} variant="secondary">
            Comprendre mon cycle
          </BrandButton>
          <BrandButton onPress={() => navigation.goBack()} variant="ghost">
            Retour
          </BrandButton>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Ton cycle</Text>
          <Pressable
            accessibilityLabel="Modifier le cycle"
            accessibilityRole="button"
            accessibilityState={{ expanded: showSettings }}
            onPress={() => setShowSettings((value) => !value)}
            style={styles.settings}
          >
            <Text style={styles.settingsIcon}>⚙︎</Text>
          </Pressable>
        </View>

        {showSettings ? (
          <CycleSettingsForm
            cycleLength={cycleLength}
            cycleStartDate={cycleStartDate}
            error={error}
            isSaving={isSaving}
            onCycleLengthChange={updateField(setCycleLength)}
            onCycleStartDateChange={updateField(setCycleStartDate)}
            onSave={handleSave}
            onSecondaryAction={() => navigation.navigate('Profile')}
            primaryLabel="Mettre à jour mon cycle"
            savingLabel="Mise à jour…"
            secondaryLabel="Retour au profil"
            showValidation={showValidation}
            success={success}
            title="Modifier le cycle"
            variant="figma"
          />
        ) : null}
        {cycle ? (
          <>
            <CycleRing cycle={cycle} />
            <Text style={styles.educationText}>
              {cycle.projection_uncertainty === 'higher'
                ? 'Ton cycle est irrégulier. Les dates et phases estimées peuvent davantage varier.'
                : 'Les dates et phases sont des estimations et peuvent varier.'}
            </Text>
            <BrandButton onPress={() => navigation.navigate('Symptoms')} variant="figmaPrimary">
              Ajouter des symptômes
            </BrandButton>
            <CycleJournal onContextChange={async () => setCycle(await getCycleView())} />
            <CycleCalendar cycle={cycle} />
            <CycleTimeline
              currentPhase={cycle.current_phase}
              projections={cycle.phase_projections}
            />
          </>
        ) : null}
        <View style={styles.educationCard}>
          <Text style={styles.educationTitle}>Comprendre mon cycle</Text>
          <Text style={styles.educationText}>
            Retrouve des repères sur chaque phase et son impact sur ta pratique.
          </Text>
          <BrandButton onPress={() => navigation.navigate('CycleEducation')} variant="secondary">
            Découvrir les contenus
          </BrandButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  educationCard: {
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg
  },
  educationText: { ...type.figmaBody, color: colors.figmaText },
  educationTitle: { ...type.subtitle, color: colors.figmaText },
  errorScreen: { flex: 1, gap: spacing.lg, justifyContent: 'center', padding: spacing.xl },
  error: { ...type.figmaBody, color: colors.roseLight, textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  loading: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  settings: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.figmaBorder
  },
  settingsIcon: { color: colors.figmaYellow, fontSize: 24 },
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.xxl, padding: spacing.xl },
  title: { ...type.figmaTitle, color: colors.figmaText }
});
