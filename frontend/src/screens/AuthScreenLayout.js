import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AuthPhotoBackground } from '../components/AuthPhotoBackground';
import { colors, spacing, type } from '../theme';

export function AuthScreenLayout({ children, footer, subtitle, title, topAccessory, background }) {
  return (
    <AuthPhotoBackground source={background}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.figmaScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {topAccessory ? <View style={styles.figmaTopAccessory}>{topAccessory}</View> : null}
          <View style={styles.figmaSheet}>
            <View style={styles.figmaHeader}>
              <Text style={styles.figmaTitle}>{title}</Text>
              <Text style={styles.figmaSubtitle}>{subtitle}</Text>
            </View>
            <View style={styles.body}>{children}</View>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthPhotoBackground>
  );
}

const styles = StyleSheet.create({
  figmaScroll: { flexGrow: 1, justifyContent: 'flex-end' },
  figmaSheet: {
    backgroundColor: 'rgba(15,15,15,0.95)',
    borderColor: colors.figmaYellow,
    borderTopWidth: 1,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    paddingHorizontal: 32,
    paddingTop: 24,
    paddingBottom: 24
  },
  figmaTopAccessory: { marginHorizontal: 32, marginBottom: 16 },
  figmaHeader: { alignItems: 'center', gap: 8, marginBottom: 24 },
  figmaTitle: {
    color: colors.figmaText,
    ...type.figmaTitle,
    textAlign: 'center'
  },
  figmaSubtitle: {
    color: colors.figmaText,
    ...type.figmaBody,
    textAlign: 'center'
  },
  body: {
    gap: spacing.lg
  },
  footer: {
    marginTop: spacing.xl
  },
  keyboard: {
    flex: 1
  }
});
