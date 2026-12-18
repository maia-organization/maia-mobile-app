import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';

import { colors, fonts, radius, spacing } from '../theme';

const mailIcon = require('../../assets/figma/icon-mail.png');
const lockIcon = require('../../assets/figma/icon-lock.png');
const eyeOffIcon = require('../../assets/figma/icon-eye-off.png');

export function TextField({
  autoCapitalize = 'none',
  autoComplete,
  blurOnSubmit,
  editable = true,
  error,
  helperText,
  keyboardType = 'default',
  label,
  leadingIcon,
  maxLength,
  onBlur,
  onChangeText,
  onFocus,
  onSubmitEditing,
  placeholder,
  returnKeyType,
  secureTextEntry = false,
  textContentType,
  value,
  variant = 'figma'
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const fieldIcon =
    leadingIcon ||
    (secureTextEntry ? lockIcon : keyboardType === 'email-address' ? mailIcon : null);

  return (
    <View style={styles.field}>
      <Text style={[styles.label, variant === 'figma' && styles.figmaLabel]}>{label}</Text>
      <View
        style={[
          styles.inputShell,
          variant === 'figma' && styles.figmaShell,
          isFocused && styles.inputFocused,
          isFocused && variant === 'figma' && styles.figmaFocused,
          error && styles.inputError
        ]}
      >
        {variant === 'figma' && fieldIcon ? (
          <Image source={fieldIcon} style={styles.figmaIcon} accessible={false} />
        ) : null}
        <TextInput
          accessibilityLabel={label}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          blurOnSubmit={blurOnSubmit}
          editable={editable}
          keyboardType={keyboardType}
          maxLength={maxLength}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          onChangeText={onChangeText}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={variant === 'figma' ? colors.figmaMuted : colors.muted}
          returnKeyType={returnKeyType}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          style={[styles.input, variant === 'figma' && styles.figmaInput]}
          textContentType={textContentType}
          value={value}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityLabel={
              isPasswordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
            }
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setIsPasswordVisible((visible) => !visible)}
            style={styles.visibilityButton}
          >
            {variant === 'figma' && !isPasswordVisible ? (
              <Image source={eyeOffIcon} style={styles.eyeIcon} accessible={false} />
            ) : (
              <Text style={styles.visibilityText}>
                {isPasswordVisible ? 'Masquer' : 'Afficher'}
              </Text>
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : helperText ? (
        <Text style={styles.helper}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  figmaIcon: { width: 20, height: 20, marginLeft: 16 },
  eyeIcon: { width: 20, height: 20 },
  figmaLabel: {
    color: colors.figmaText,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22.4,
    letterSpacing: 0.28
  },
  figmaShell: {
    backgroundColor: colors.ink,
    borderColor: colors.figmaBorder,
    borderWidth: 0.5,
    borderRadius: 8
  },
  figmaInput: { fontSize: 14 },
  field: {
    gap: spacing.sm
  },
  error: {
    color: colors.roseLight,
    fontFamily: fonts.strong,
    fontSize: 12,
    letterSpacing: 0,
    lineHeight: 17
  },
  helper: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    letterSpacing: 0,
    lineHeight: 17
  },
  input: {
    color: colors.white,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    minHeight: 52,
    includeFontPadding: false,
    textAlignVertical: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm
  },
  inputShell: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: colors.borderLight,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 54,
    overflow: 'hidden'
  },
  inputFocused: {
    backgroundColor: colors.surface,
    borderColor: colors.honey,
    borderWidth: 1
  },
  figmaFocused: { backgroundColor: colors.ink },
  inputError: {
    borderColor: colors.roseLight
  },
  label: {
    color: colors.cream,
    fontFamily: fonts.strong,
    fontSize: 13,
    letterSpacing: 0
  },
  visibilityButton: {
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'center',
    minWidth: 76,
    paddingHorizontal: spacing.md
  },
  visibilityText: {
    color: colors.honey,
    fontFamily: fonts.strong,
    fontSize: 12,
    letterSpacing: 0
  }
});
