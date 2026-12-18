import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AuthPhotoBackground } from '../components/AuthPhotoBackground';
import { BrandButton } from '../components/BrandButton';
import { colors, radius, spacing, type } from '../theme';

const slides = [
  {
    title: 'Un profil qui te ressemble.',
    text: 'Renseigne ton niveau et tes objectifs pour avancer à ton propre rythme.'
  },
  {
    title: 'Des séances pensées pour toi.',
    text: 'Découvre des entraînements qui s’adaptent à ton énergie du jour.'
  },
  {
    title: 'Ton cycle, ton allié.',
    text: 'Comprends ses phases pour courir avec ton corps, jamais contre lui.'
  },
  {
    title: 'Une communauté qui avance avec toi.',
    text: 'Partage tes progrès et puise de l’élan auprès d’autres runneuses.'
  }
];

export function OnboardingScreen({ navigation, onComplete }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);
  const slide = slides[currentIndex];
  const isLastSlide = currentIndex === slides.length - 1;

  const finish = async () => {
    if (isCompleting) return;

    setIsCompleting(true);
    try {
      await onComplete();
    } catch {
      // Keep the current session usable if persisting onboarding fails.
    } finally {
      navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
    }
  };

  const handlePrimaryAction = () => {
    if (isLastSlide) {
      void finish();
      return;
    }

    setCurrentIndex((index) => index + 1);
  };

  return (
    <AuthPhotoBackground
      gradient
      source={require('../../assets/figma/password-reset-background.jpg')}
    >
      <ScrollView contentContainerStyle={styles.screen}>
        <View style={styles.topBar}>
          <View
            accessibilityLabel={`Étape ${currentIndex + 1} sur ${slides.length}`}
            style={styles.pagination}
          >
            {slides.map((item, index) => (
              <View
                key={item.title}
                style={[styles.dot, index <= currentIndex && styles.activeDot]}
              />
            ))}
          </View>
          <BrandButton
            compact
            disabled={isCompleting}
            onPress={() => void finish()}
            variant="ghost"
          >
            Passer
          </BrandButton>
        </View>
        <View style={styles.copy}>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.text}>{slide.text}</Text>
          <BrandButton disabled={isCompleting} onPress={handlePrimaryAction} variant="figmaPrimary">
            {isLastSlide ? 'Découvrir Maïa' : 'Continuer'}
          </BrandButton>
        </View>
      </ScrollView>
    </AuthPhotoBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 32,
    paddingVertical: 24
  },
  topBar: { alignItems: 'center', flexDirection: 'row', gap: spacing.lg },
  pagination: { flex: 1, flexDirection: 'row', gap: spacing.xs },
  dot: { backgroundColor: colors.figmaBorder, borderRadius: radius.round, flex: 1, height: 4 },
  activeDot: { backgroundColor: colors.figmaYellow },
  copy: {
    gap: spacing.lg,
    marginTop: 140
  },
  title: { ...type.figmaTitle, color: colors.figmaText },
  text: { ...type.figmaBody, color: colors.figmaText }
});
