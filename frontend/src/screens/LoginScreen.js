import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';

import { AuthPhotoBackground } from '../components/AuthPhotoBackground';
import { BackButton } from '../components/BackButton';
import { BrandButton } from '../components/BrandButton';
import { TextField } from '../components/TextField';
import { loginUser } from '../services/authApi';
import { colors, fonts, type } from '../theme';
import { isValidEmail } from '../utils/validation';

const background = require('../../assets/figma/login-background.jpg');

export function LoginScreen({ navigation, onAuthenticated }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touched, setTouched] = useState({});
  const emailIsValid = isValidEmail(email);
  const passwordIsValid = password.length > 0 && password.length <= 128;
  const canSubmit = emailIsValid && passwordIsValid;
  const updateField = (setter) => (value) => {
    setter(value);
    setError('');
  };

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) {
      setTouched({ email: true, password: true });
      setError('Vérifie les champs indiqués.');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const authData = await loginUser({
        email: email.trim().toLowerCase(),
        password
      });

      await onAuthenticated(authData);
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }]
      });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthPhotoBackground source={background}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.backRow}>
            <BackButton onPress={() => navigation.goBack()} disabled={isSubmitting} />
          </View>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.title}>Se connecter</Text>
              <Text style={styles.subtitle}>
                Connecte-toi pour retrouver ton profil, ton cycle et tes prochaines séances.
              </Text>
            </View>
            <TextField
              variant="figma"
              autoComplete="email"
              error={touched.email && !emailIsValid ? 'Entre une adresse email valide.' : ''}
              keyboardType="email-address"
              label="Email"
              maxLength={254}
              onBlur={() => setTouched((current) => ({ ...current, email: true }))}
              onChangeText={updateField(setEmail)}
              placeholder="toi@email.com"
              returnKeyType="next"
              textContentType="emailAddress"
              value={email}
            />
            <TextField
              variant="figma"
              autoComplete="password"
              error={touched.password && !passwordIsValid ? 'Entre ton mot de passe.' : ''}
              label="Mot de passe"
              maxLength={128}
              onBlur={() => setTouched((current) => ({ ...current, password: true }))}
              onChangeText={updateField(setPassword)}
              onSubmitEditing={handleSubmit}
              placeholder="Ton mot de passe"
              returnKeyType="done"
              secureTextEntry
              textContentType="password"
              value={password}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('PasswordResetRequest')}
              style={styles.forgot}
            >
              <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
            </Pressable>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <BrandButton
              disabled={isSubmitting}
              onPress={handleSubmit}
              testID="login-submit"
              variant="figmaPrimary"
            >
              {isSubmitting ? 'Connexion...' : 'Se connecter'}
            </BrandButton>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Pas encore de compte ? Rejoins l'aventure"
              onPress={() => navigation.navigate('Register')}
              style={styles.register}
            >
              <Text style={styles.registerText}>
                Tu n’as pas de compte ? <Text style={styles.registerLink}>S’inscrire</Text>
              </Text>
            </Pressable>
            <Text style={styles.notice}>
              Maïa accompagne ton entraînement. L'application ne remplace pas un avis médical.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthPhotoBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'flex-end' },
  backRow: { marginHorizontal: 20, marginBottom: 8 },
  sheet: {
    backgroundColor: 'rgba(15,15,15,0.84)',
    borderColor: colors.figmaYellow,
    borderTopWidth: 1,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    paddingHorizontal: 32,
    paddingTop: 32,
    paddingBottom: 32,
    gap: 16
  },
  header: { alignItems: 'center', gap: 8, marginBottom: 17 },
  title: {
    color: colors.figmaText,
    ...type.figmaTitle,
    textAlign: 'center'
  },
  subtitle: {
    color: colors.figmaText,
    ...type.figmaBody,
    textAlign: 'center'
  },
  forgot: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
  forgotText: { color: '#A7A193', fontFamily: fonts.body, fontSize: 12 },
  register: { minHeight: 44, justifyContent: 'center' },
  registerText: { color: colors.figmaText, fontFamily: fonts.body, fontSize: 13 },
  registerLink: { color: colors.figmaYellow, textDecorationLine: 'underline' },
  notice: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center'
  },
  error: {
    color: colors.roseLight,
    fontFamily: fonts.strong,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center'
  }
});
