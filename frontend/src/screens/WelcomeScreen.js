import { useEffect, useRef } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AuthPhotoBackground } from '../components/AuthPhotoBackground';
import { BrandButton } from '../components/BrandButton';
import { colors, spacing, type } from '../theme';

export function WelcomeScreen({ navigation }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true
    });
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <AuthPhotoBackground
      gradient
      source={require('../../assets/figma/password-reset-background.jpg')}
    >
      <ScrollView contentContainerStyle={styles.screen} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.copy, { opacity }]}>
          <View style={styles.header}>
            <Text style={styles.title}>Ton corps n’est pas un frein, c’est ton guide</Text>
            <Text style={styles.subtitle}>
              L’application de running qui s’adapte à ton cycle, pas l’inverse.
            </Text>
          </View>
          <View style={styles.actions}>
            <BrandButton onPress={() => navigation.navigate('Register')} variant="figmaPrimary">
              Commencer
            </BrandButton>
            <BrandButton onPress={() => navigation.navigate('Login')} variant="ghost">
              J'ai déjà un compte
            </BrandButton>
          </View>
        </Animated.View>
      </ScrollView>
    </AuthPhotoBackground>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, justifyContent: 'flex-end' },
  copy: {
    paddingHorizontal: 32,
    paddingBottom: 24,
    gap: 22,
    marginTop: 160
  },
  header: { gap: spacing.sm },
  title: { ...type.figmaTitle, letterSpacing: -0.3, color: colors.figmaText },
  subtitle: { ...type.figmaBody, color: colors.figmaText },
  actions: { gap: spacing.md }
});
