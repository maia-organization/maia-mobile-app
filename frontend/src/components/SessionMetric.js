import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, spacing, type } from '../theme';

export function SessionMetric({ label, spokenValue, value }) {
  return (
    <View accessibilityLabel={`${label} ${spokenValue ?? value}`} accessible style={styles.metric}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  metric: { flex: 1, gap: spacing.xs, paddingVertical: spacing.sm },
  label: { ...type.figmaBody, color: colors.muted },
  value: { color: colors.figmaText, fontFamily: fonts.mediumHeading, fontSize: 30, lineHeight: 36 }
});
