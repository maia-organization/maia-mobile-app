import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '../theme';

export function BackButton({ onPress, label = 'Retour', disabled = false }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.target, (pressed || disabled) && styles.pressed]}
    >
      <View style={styles.circle}>
        <View style={styles.chevron} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44
  },
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.ink,
    borderColor: colors.figmaBorder,
    borderWidth: 1
  },
  chevron: {
    width: 10,
    height: 10,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.figmaYellow,
    transform: [{ rotate: '45deg' }],
    marginLeft: 4
  },
  pressed: { opacity: 0.65 }
});
