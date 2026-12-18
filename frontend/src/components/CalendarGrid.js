import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '../theme';

const weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export function CalendarGrid({ days, selectedDate, onSelect }) {
  const offset = (days[0].date.getUTCDay() + 6) % 7;
  const weekCount = Math.ceil((offset + days.length) / 7);

  return (
    <View style={styles.grid}>
      <View style={styles.week}>
        {weekdays.map((label) => (
          <Text key={label} style={styles.weekday}>
            {label}
          </Text>
        ))}
      </View>
      {Array.from({ length: weekCount }, (_, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {weekdays.map((label, dayIndex) => {
            const day = days[weekIndex * 7 + dayIndex - offset];
            if (!day) return <View key={label} style={styles.cell} />;

            const selected = day.isoDate === selectedDate;
            const Cell = onSelect ? Pressable : View;
            return (
              <Cell
                key={label}
                accessible
                accessibilityLabel={day.accessibilityLabel}
                accessibilityRole={onSelect ? 'button' : undefined}
                accessibilityState={onSelect ? { selected } : undefined}
                onPress={onSelect ? () => onSelect(day.isoDate) : undefined}
                style={[styles.cell, selected && styles.selected]}
              >
                <Text style={[styles.date, selected && styles.dateSelected]}>
                  {day.date.getUTCDate()}
                </Text>
                {day.color && <View style={[styles.dot, { backgroundColor: day.color }]} />}
              </Cell>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: spacing.xs },
  week: { flexDirection: 'row', gap: 3 },
  weekday: {
    flex: 1,
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 11,
    textAlign: 'center'
  },
  cell: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radius.round,
    borderWidth: 1,
    borderColor: 'transparent'
  },
  selected: { borderColor: colors.figmaYellow, backgroundColor: colors.surface },
  date: { color: colors.figmaText, fontFamily: fonts.strong, fontSize: 13 },
  dateSelected: { color: colors.figmaYellow },
  dot: { width: 7, height: 7, borderRadius: 4 }
});
