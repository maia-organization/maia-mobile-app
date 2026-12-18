import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '../components/BackButton';
import { BrandButton } from '../components/BrandButton';
import { PasswordRequirements } from '../components/PasswordRequirements';
import { TextField } from '../components/TextField';
import { AuthScreenLayout } from './AuthScreenLayout';
import { registerUser } from '../services/authApi';
import { colors, fonts, radius, spacing, type } from '../theme';
import {
  isNumberInRange,
  isStrongPassword,
  isValidEmail,
  isValidIsoDate
} from '../utils/validation';

const steps = [
  { title: 'S’inscrire', subtitle: 'Crée ton compte pour suivre tes progrès.' },
  {
    title: 'Ton profil de runneuse',
    subtitle: 'Maïa adapte tes séances à ton niveau et à ton objectif.'
  },
  {
    title: 'Ton cycle',
    subtitle: 'Ces infos servent à placer ton entraînement dans la bonne phase du cycle.'
  }
];
const levels = [
  { label: 'Débutante', value: 'debutante' },
  { label: 'Intermédiaire', value: 'intermediaire' },
  { label: 'Avancée', value: 'avancee' }
];
const goals = [
  { label: 'Régularité', value: 'regularite' },
  { label: 'Endurance', value: 'endurance' },
  { label: 'Performance', value: 'performance' }
];

export function RegisterScreen({ navigation, onAuthenticated }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [level, setLevel] = useState('debutante');
  const [goal, setGoal] = useState('regularite');
  const [cycleStartDate, setCycleStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [cycleLength, setCycleLength] = useState('28');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touched, setTouched] = useState({});
  const nameIsValid = name.trim().length >= 2 && name.trim().length <= 50;
  const emailIsValid = isValidEmail(email);
  const passwordIsValid = isStrongPassword(password);
  const confirmationIsValid = passwordConfirmation.length > 0 && passwordConfirmation === password;
  const accountIsValid = nameIsValid && emailIsValid && passwordIsValid && confirmationIsValid;
  const cycleLengthValue = Number(cycleLength);
  const cycleIsValid =
    isValidIsoDate(cycleStartDate) &&
    Number.isInteger(cycleLengthValue) &&
    isNumberInRange(cycleLengthValue, 21, 40);
  const canSubmit = accountIsValid && cycleIsValid;

  const touch = (field) => setTouched((current) => ({ ...current, [field]: true }));
  const updateField = (setter) => (value) => {
    setter(value);
    setError('');
  };

  const markAccountTouched = () => {
    setTouched((current) => ({
      ...current,
      email: true,
      name: true,
      password: true,
      passwordConfirmation: true
    }));
  };

  const goNext = () => {
    setError('');

    if (step === 0 && !accountIsValid) {
      markAccountTouched();
      setError('Vérifie les champs indiqués avant de continuer.');
      return;
    }

    setStep((currentStep) => Math.min(currentStep + 1, steps.length - 1));
  };

  const goBack = () => {
    setError('');
    if (step === 0) navigation.goBack();
    else setStep((currentStep) => currentStep - 1);
  };

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) {
      markAccountTouched();
      setTouched((current) => ({ ...current, cycleLength: true, cycleStartDate: true }));

      if (!cycleIsValid) {
        setError('Vérifie les informations de ton cycle.');
      } else {
        setError('Vérifie les champs indiqués avant de créer ton compte.');
      }

      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const authData = await registerUser({
        cycle_length: cycleLengthValue,
        cycle_start_date: cycleStartDate,
        email: email.trim().toLowerCase(),
        goal,
        level,
        name: name.trim(),
        password
      });

      await onAuthenticated(authData);
      navigation.reset({
        index: 0,
        routes: [{ name: 'RunningPreferences', params: { onboarding: true } }]
      });
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreenLayout
      background={require('../../assets/figma/password-reset-background.jpg')}
      footer={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Déjà un compte ? Connecte-toi"
          onPress={() => navigation.navigate('Login')}
          style={styles.loginLink}
        >
          <Text style={styles.loginText}>
            Déjà un compte ? <Text style={styles.loginAccent}>Connecte-toi</Text>
          </Text>
        </Pressable>
      }
      step={step}
      subtitle={steps[step].subtitle}
      title={steps[step].title}
      topAccessory={
        <View style={styles.topBar}>
          <BackButton onPress={goBack} disabled={isSubmitting} />
          <View accessibilityLabel={`Étape ${step + 1} sur ${steps.length}`} style={styles.stepper}>
            {steps.map((item, index) => (
              <View
                key={item.title}
                style={[styles.stepDot, index <= step && styles.stepDotActive]}
              />
            ))}
          </View>
          <View style={styles.stepperBalance} />
        </View>
      }
    >
      {step === 0 ? (
        <View style={styles.stepContent}>
          <TextField
            variant="figma"
            autoCapitalize="words"
            error={touched.name && !nameIsValid ? 'Saisis un prénom de 2 à 50 caractères.' : ''}
            label="Prénom"
            leadingIcon={require('../../assets/figma/icon-user.svg')}
            maxLength={50}
            onBlur={() => touch('name')}
            onChangeText={updateField(setName)}
            placeholder="Ton prénom"
            returnKeyType="next"
            value={name}
          />
          <TextField
            variant="figma"
            autoComplete="email"
            error={touched.email && !emailIsValid ? 'Entre une adresse email valide.' : ''}
            keyboardType="email-address"
            label="Email"
            maxLength={254}
            onBlur={() => touch('email')}
            onChangeText={updateField(setEmail)}
            placeholder="toi@email.com"
            returnKeyType="next"
            textContentType="emailAddress"
            value={email}
          />
          <TextField
            variant="figma"
            autoComplete="new-password"
            error={
              touched.password && !passwordIsValid
                ? 'Le mot de passe ne respecte pas encore toutes les règles.'
                : ''
            }
            label="Mot de passe"
            maxLength={128}
            onBlur={() => touch('password')}
            onChangeText={updateField(setPassword)}
            placeholder="Crée un mot de passe solide"
            returnKeyType="next"
            secureTextEntry
            textContentType="newPassword"
            value={password}
          />
          <PasswordRequirements password={password} />
          <TextField
            variant="figma"
            autoComplete="new-password"
            error={
              touched.passwordConfirmation && !confirmationIsValid
                ? 'Les deux mots de passe doivent être identiques.'
                : ''
            }
            label="Confirme le mot de passe"
            maxLength={128}
            onBlur={() => touch('passwordConfirmation')}
            onChangeText={updateField(setPasswordConfirmation)}
            onSubmitEditing={goNext}
            placeholder="Saisis-le une seconde fois"
            returnKeyType="next"
            secureTextEntry
            textContentType="newPassword"
            value={passwordConfirmation}
          />
        </View>
      ) : null}

      {step === 1 ? (
        <View style={styles.stepContent}>
          <View style={styles.optionGroup}>
            <Text style={styles.groupLabel}>Ton niveau</Text>
            <View style={styles.optionGrid}>
              {levels.map((option) => (
                <ProfileOption
                  key={option.value}
                  label={option.label}
                  selected={level === option.value}
                  onPress={() => setLevel(option.value)}
                />
              ))}
            </View>
          </View>

          <View style={styles.optionGroup}>
            <Text style={styles.groupLabel}>Ton objectif</Text>
            <View style={styles.optionGrid}>
              {goals.map((option) => (
                <ProfileOption
                  key={option.value}
                  label={option.label}
                  selected={goal === option.value}
                  onPress={() => setGoal(option.value)}
                />
              ))}
            </View>
          </View>
        </View>
      ) : null}

      {step === 2 ? (
        <View style={styles.stepContent}>
          <TextField
            variant="figma"
            error={
              touched.cycleStartDate && !isValidIsoDate(cycleStartDate)
                ? "Entre une date valide qui n'est pas dans le futur."
                : ''
            }
            helperText="Format : AAAA-MM-JJ"
            keyboardType="numbers-and-punctuation"
            label="Début des dernières règles"
            maxLength={10}
            onBlur={() => touch('cycleStartDate')}
            onChangeText={updateField(setCycleStartDate)}
            placeholder="AAAA-MM-JJ"
            returnKeyType="next"
            value={cycleStartDate}
          />
          <TextField
            variant="figma"
            error={
              touched.cycleLength &&
              (!Number.isInteger(cycleLengthValue) || !isNumberInRange(cycleLengthValue, 21, 40))
                ? 'Saisis une durée comprise entre 21 et 40 jours.'
                : ''
            }
            helperText="Entre 21 et 40 jours"
            keyboardType="number-pad"
            label="Durée moyenne du cycle"
            maxLength={2}
            onBlur={() => touch('cycleLength')}
            onChangeText={updateField(setCycleLength)}
            onSubmitEditing={handleSubmit}
            placeholder="28"
            returnKeyType="done"
            value={cycleLength}
          />
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        {step < steps.length - 1 ? (
          <BrandButton onPress={goNext} variant="figmaPrimary">
            Continuer
          </BrandButton>
        ) : (
          <BrandButton disabled={isSubmitting} onPress={handleSubmit} variant="figmaPrimary">
            {isSubmitting ? 'Création...' : 'Créer le compte'}
          </BrandButton>
        )}
      </View>
    </AuthScreenLayout>
  );
}

function ProfileOption({ label, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <Text style={styles.optionText}>{label}</Text>
      <View style={[styles.radio, selected && styles.radioSelected]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepper: { flexDirection: 'row', gap: spacing.xs, flex: 1 },
  stepperBalance: { width: 44 },
  stepDot: { flex: 1, height: 4, borderRadius: radius.round, backgroundColor: colors.figmaBorder },
  stepDotActive: { backgroundColor: colors.figmaYellow },
  stepContent: { gap: spacing.md },
  loginLink: { minHeight: 44, justifyContent: 'center' },
  loginText: { ...type.body, color: colors.figmaText },
  loginAccent: { color: colors.figmaYellow, textDecorationLine: 'underline' },
  optionGroup: { gap: spacing.sm },
  optionGrid: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderColor: colors.figmaBorder,
    borderWidth: 1,
    borderRadius: radius.sm,
    minHeight: 44,
    paddingHorizontal: spacing.md
  },
  optionSelected: { borderColor: colors.figmaYellow },
  optionText: { ...type.figmaBody, color: colors.figmaText },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: colors.figmaMuted },
  radioSelected: { borderColor: colors.figmaYellow, borderWidth: 5, backgroundColor: colors.ink },
  groupLabel: {
    color: colors.cream,
    fontFamily: fonts.strong,
    fontSize: 13,
    letterSpacing: 0
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.sm
  },
  error: {
    color: colors.roseLight,
    fontFamily: fonts.strong,
    fontSize: 13,
    letterSpacing: 0,
    lineHeight: 18,
    textAlign: 'center'
  }
});
