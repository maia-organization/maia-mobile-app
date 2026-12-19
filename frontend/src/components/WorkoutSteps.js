import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, type } from '../theme';
import { formatDistance, formatDuration } from '../utils/sessionFormat';

export function WorkoutSteps({ steps = [], results = [], currentIndex }) {
  if (!steps.length) return null;
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Les étapes de ta séance</Text>
      {steps.map((step, index) => (
        <View key={index} style={styles.row}>
          <Text
            style={index === currentIndex ? styles.active : styles.text}
            accessibilityLiveRegion={index === currentIndex ? 'polite' : 'none'}
          >
            {index === currentIndex ? 'En cours · ' : ''}
            {index + 1}. {step.title}
          </Text>
          <Text style={styles.text}>
            Cible : {step.target_duration != null ? formatDuration(step.target_duration) : ''}
            {step.target_distance != null ? ` ${formatDistance(step.target_distance)}` : ''}
          </Text>
          {results[index] ? (
            <Text style={styles.text}>
              {formatDuration(results[index].duration)} · {formatDistance(results[index].distance)}{' '}
              · {results[index].completed ? 'Terminée' : 'Interrompue'}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  container: { gap: spacing.md },
  row: { gap: spacing.xs },
  heading: { ...type.subtitle, color: colors.cream },
  text: { ...type.figmaBody, color: colors.muted },
  active: { ...type.figmaBody, color: colors.figmaYellow }
});
