import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandButton } from '../components/BrandButton';
import { saveSessionFeedback } from '../services/userApi';
import { colors, fonts, radius, spacing, type } from '../theme';

const runnerPhoto = require('../../assets/figma/login-background.jpg');

const questions = [
  { key: 'energy', label: 'Énergie', low: 'Peu d’énergie', high: 'Pleine d’énergie' },
  { key: 'fatigue', label: 'Fatigue', low: 'Très peu fatiguée', high: 'Très fatiguée' },
  { key: 'pain', label: 'Douleur', low: 'Aucune douleur', high: 'Douleur importante' },
  { key: 'motivation', label: 'Motivation', low: 'Peu motivée', high: 'Très motivée' }
];

export function FeedbackScreen({ navigation, route }) {
  const [feedback, setFeedback] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const finish = () => {
    if (route.params.returnToCommunity) {
      navigation.replace('MainTabs', { screen: 'Community' });
    } else {
      navigation.popToTop();
    }
  };

  const handleSave = async () => {
    if (Object.keys(feedback).length === 0) {
      Alert.alert('Choisis au moins une option', 'Ou passe cette étape si tu préfères.');
      return;
    }

    setIsSaving(true);
    try {
      await saveSessionFeedback(route.params.sessionId, feedback);
      finish();
    } catch (error) {
      Alert.alert('Impossible d’enregistrer le ressenti', error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image
            source={runnerPhoto}
            contentFit="cover"
            contentPosition={{ top: '12%', left: '50%' }}
            accessible={false}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={['rgba(15,15,15,0.12)', colors.ink]}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        </View>
        <View style={styles.content}>
          <View style={styles.heading}>
            <Text style={styles.title}>Comment l’as-tu vécue ?</Text>
            <Text style={styles.subtitle}>Quelques secondes suffisent. C’est facultatif.</Text>
          </View>

          <View style={styles.questions}>
            {questions.map((question) => (
              <View key={question.key} style={styles.question}>
                <Text style={styles.questionLabel}>{question.label}</Text>
                <View accessibilityLabel={`${question.label}, de 1 à 5`} style={styles.scale}>
                  {[1, 2, 3, 4, 5].map((value) => {
                    const selected = feedback[question.key] === value;
                    return (
                      <Pressable
                        accessibilityLabel={`${question.label} ${value} sur 5`}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        key={value}
                        onPress={() =>
                          setFeedback((current) => ({ ...current, [question.key]: value }))
                        }
                        style={[styles.option, selected && styles.optionSelected]}
                      >
                        <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                          {value}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.legend}>
                  <Text style={styles.legendText}>{question.low}</Text>
                  <Text style={[styles.legendText, styles.legendEnd]}>{question.high}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <BrandButton
              disabled={isSaving}
              onPress={() => void handleSave()}
              variant="figmaPrimary"
            >
              {isSaving ? 'Enregistrement…' : 'Enregistrer mon ressenti'}
            </BrandButton>
            <BrandButton disabled={isSaving} onPress={finish} variant="ghost">
              Passer cette étape
            </BrandButton>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.ink, flex: 1 },
  screen: { flexGrow: 1 },
  hero: { height: 160, overflow: 'hidden' },
  content: {
    flexGrow: 1,
    backgroundColor: colors.ink,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopColor: colors.figmaBorder,
    borderTopWidth: 1,
    marginTop: -32,
    padding: spacing.xl,
    gap: spacing.lg
  },
  heading: { gap: spacing.sm, alignItems: 'center' },
  title: { ...type.figmaTitle, color: colors.figmaText, textAlign: 'center' },
  subtitle: { ...type.figmaBody, color: colors.figmaText, textAlign: 'center' },
  questions: { gap: spacing.md },
  question: {
    borderBottomColor: colors.figmaBorder,
    borderBottomWidth: 1,
    gap: spacing.sm,
    paddingBottom: spacing.md
  },
  questionLabel: { color: colors.figmaText, fontFamily: fonts.mediumHeading, fontSize: 20 },
  scale: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'space-between' },
  option: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.figmaBorder,
    borderRadius: radius.round,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    flex: 1
  },
  optionSelected: { backgroundColor: colors.figmaYellow, borderColor: colors.figmaYellow },
  optionText: { color: colors.figmaText, fontFamily: fonts.strong, fontSize: 16 },
  optionTextSelected: { color: colors.ink },
  legend: { flexDirection: 'row', justifyContent: 'space-between' },
  legendText: {
    color: colors.muted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 14
  },
  legendEnd: { textAlign: 'right' },
  actions: { gap: spacing.md, marginTop: 'auto' }
});
