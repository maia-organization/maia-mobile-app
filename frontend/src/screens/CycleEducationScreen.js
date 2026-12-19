import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { getCycleView, getProfile } from '../services/userApi';
import { colors, fonts, radius, spacing, type } from '../theme';

const phases = [
  {
    id: 'menstrual',
    title: 'Phase menstruelle',
    impact:
      'Le cycle commence le premier jour des règles. Des crampes ou de la fatigue peuvent rendre un effort habituel moins confortable.',
    recommendation:
      'Si tu as envie de bouger, essaie une marche ou un footing facile. Tu peux raccourcir la sortie ou te reposer selon ton ressenti.'
  },
  {
    id: 'follicular',
    title: 'Phase folliculaire',
    impact:
      'Cette phase commence avec les règles et se poursuit jusqu’à l’ovulation. Les sensations à l’entraînement varient d’une personne à l’autre.',
    recommendation:
      'Pars à une allure confortable, puis ajuste la séance selon ton énergie et les sensations de l’échauffement.'
  },
  {
    id: 'ovulatory',
    title: 'Phase ovulatoire',
    impact:
      'Le moment de l’ovulation varie d’un cycle à l’autre. Une date estimée ne prédit pas tes performances.',
    recommendation:
      'Garde la séance prévue si elle te convient. Ajuste ton effort si tu ressens une gêne.'
  },
  {
    id: 'luteal',
    title: 'Phase lutéale',
    impact:
      'Entre l’ovulation et les prochaines règles, certaines personnes ressentent de la fatigue, des ballonnements ou des changements d’humeur.',
    recommendation:
      'Si la séance te paraît plus exigeante que d’habitude, ralentis, raccourcis-la ou prévois davantage de récupération.'
  }
];

const sources = [
  [
    'Office on Women’s Health',
    'https://womenshealth.gov/getting-active/physical-activity-menstrual-cycle'
  ],
  ['Revue scientifique sur le cycle et la performance', 'https://pubmed.ncbi.nlm.nih.gov/32661839/']
];

async function loadFavorites() {
  const { user } = await getProfile();
  const key = `maia.cycle-education.favorites.${user.id}`;
  const stored = JSON.parse((await AsyncStorage.getItem(key)) || '[]');
  return {
    key,
    ids: phases.filter(({ id }) => Array.isArray(stored) && stored.includes(id)).map(({ id }) => id)
  };
}

export function CycleEducationScreen({ navigation, route }) {
  const [cycle, setCycle] = useState(null);
  const [favorites, setFavorites] = useState(null);
  const [cycleError, setCycleError] = useState(false);
  const [favoritesError, setFavoritesError] = useState(false);
  const [sourceError, setSourceError] = useState(false);
  const [loadVersion, setLoadVersion] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const saving = useRef(false);

  useEffect(() => {
    let active = true;
    getCycleView()
      .then((view) => {
        if (active) {
          setCycle(view);
          setCycleError(false);
        }
      })
      .catch(() => {
        if (active) setCycleError(true);
      });
    loadFavorites()
      .then((stored) => {
        if (active) {
          setFavorites(stored);
          setFavoritesError(false);
        }
      })
      .catch(() => {
        if (active) setFavoritesError(true);
      });
    return () => {
      active = false;
    };
  }, [loadVersion]);

  const toggleFavorite = async (phaseId) => {
    if (!favorites || saving.current) return;
    saving.current = true;
    setIsSaving(true);
    setFavoritesError(false);
    const ids = favorites.ids.includes(phaseId)
      ? favorites.ids.filter((id) => id !== phaseId)
      : [...favorites.ids, phaseId];
    try {
      await AsyncStorage.setItem(favorites.key, JSON.stringify(ids));
      setFavorites({ key: favorites.key, ids });
    } catch {
      setFavoritesError(true);
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  };

  const openSource = async (url) => {
    setSourceError(false);
    try {
      await Linking.openURL(url);
    } catch {
      setSourceError(true);
    }
  };

  const current =
    route?.params?.currentFirst && phases.find((phase) => phase.id === cycle?.current_phase);
  const cards = current ? [current, ...phases.filter((phase) => phase !== current)] : phases;
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>COMPRENDRE MON CYCLE</Text>
          <Text style={styles.title}>Cycle et course</Text>
          <Text style={styles.subtitle}>
            Des repères simples pour mieux comprendre les liens entre ton cycle et ta pratique.
          </Text>
        </View>

        <View accessibilityLabel="Schéma des quatre phases du cycle" style={styles.diagram}>
          {phases.map((phase, index) => (
            <View key={phase.id} style={styles.diagramStep}>
              <View style={styles.diagramDot} />
              <Text style={styles.diagramText}>{phase.title.replace('Phase ', '')}</Text>
              {index < phases.length - 1 ? <View style={styles.diagramLine} /> : null}
            </View>
          ))}
        </View>

        <Text style={styles.cardText}>
          Les recherches ne dégagent pas de règle d’entraînement valable pour tout le monde.
          Appuie-toi sur tes sensations et sur la façon dont elles évoluent au fil de tes cycles.
        </Text>
        {cycle && (
          <Text style={styles.days}>
            Jour {cycle.cycle_day} · {cycle.current_phase_label} estimée
          </Text>
        )}
        {cycleError && (
          <Text accessibilityLiveRegion="polite" style={styles.days}>
            Impossible de récupérer la phase estimée de ton cycle.
          </Text>
        )}
        {favoritesError && (
          <Text accessibilityLiveRegion="polite" style={styles.days}>
            Impossible de charger ou d’enregistrer tes favoris.
          </Text>
        )}
        {(cycleError || (favoritesError && !favorites)) && (
          <BrandButton
            disabled={isSaving}
            onPress={() => setLoadVersion((version) => version + 1)}
            variant="secondary"
          >
            Réessayer
          </BrandButton>
        )}

        {cards.map((phase) => {
          const isFavorite = Boolean(favorites?.ids.includes(phase.id));
          return (
            <View key={phase.id} style={styles.phaseCard}>
              <View style={styles.phaseHeading}>
                <View>
                  <Text style={styles.phaseTitle}>{phase.title}</Text>
                  {cycle?.current_phase === phase.id && (
                    <Text style={styles.days}>Ta phase estimée</Text>
                  )}
                </View>
                <Pressable
                  accessibilityLabel={`${isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} · ${phase.title}`}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !favorites || isSaving, selected: isFavorite }}
                  disabled={!favorites || isSaving}
                  onPress={() => {
                    void toggleFavorite(phase.id);
                  }}
                  style={({ pressed }) => [styles.favoriteButton, pressed && styles.pressed]}
                >
                  <Text style={styles.favoriteText}>{isFavorite ? '★' : '☆'}</Text>
                </Pressable>
              </View>
              <Text style={styles.sectionLabel}>IMPACT SUR LE SPORT</Text>
              <Text style={styles.cardText}>{phase.impact}</Text>
              <Text style={styles.sectionLabel}>RECOMMANDATION</Text>
              <Text style={styles.cardText}>{phase.recommendation}</Text>
            </View>
          );
        })}

        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>
            Maïa accompagne ta pratique sportive et ne remplace pas l’avis d’un professionnel de
            santé.
          </Text>
        </View>

        <View style={styles.header}>
          <Text style={styles.phaseTitle}>Sources</Text>
          {sources.map(([label, url]) => (
            <BrandButton
              key={url}
              onPress={() => {
                void openSource(url);
              }}
              variant="ghost"
            >
              {label}
            </BrandButton>
          ))}
          {sourceError && (
            <Text accessibilityLiveRegion="polite" style={styles.days}>
              Impossible d’ouvrir cette source.
            </Text>
          )}
        </View>

        <BrandButton onPress={() => navigation.goBack()} variant="secondary">
          Retour à mon cycle
        </BrandButton>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  cardText: { color: colors.cream, fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  days: { color: colors.muted, fontFamily: fonts.body, fontSize: 14, marginTop: spacing.xs },
  diagram: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingVertical: spacing.sm },
  diagramDot: { backgroundColor: colors.rose, borderRadius: 7, height: 14, width: 14 },
  diagramLine: {
    backgroundColor: colors.honey,
    height: 2,
    marginHorizontal: spacing.xs,
    width: 12
  },
  diagramStep: { alignItems: 'center', flexDirection: 'row', gap: spacing.xs },
  diagramText: {
    color: colors.honey,
    fontFamily: fonts.strong,
    fontSize: 10,
    textTransform: 'uppercase'
  },
  disclaimer: { borderLeftColor: colors.rose, borderLeftWidth: 3, paddingLeft: spacing.md },
  disclaimerText: { color: colors.muted, fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
  eyebrow: { ...type.eyebrow, color: colors.rose },
  favoriteButton: {
    alignItems: 'center',
    borderColor: colors.honey,
    borderRadius: 20,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 44
  },
  favoriteText: { color: colors.honey, fontSize: 24, lineHeight: 28 },
  header: { gap: spacing.md },
  phaseCard: {
    backgroundColor: colors.surface,
    borderColor: colors.borderLight,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg
  },
  phaseHeading: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between' },
  phaseTitle: { color: colors.white, fontFamily: fonts.heading, fontSize: 23, lineHeight: 29 },
  pressed: { opacity: 0.7 },
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { gap: spacing.xl, padding: spacing.xl },
  sectionLabel: { ...type.eyebrow, color: colors.rose, marginTop: spacing.sm },
  subtitle: { color: colors.cream, fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  title: { ...type.title, color: colors.white }
});
