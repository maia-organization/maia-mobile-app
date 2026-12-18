import { StyleSheet, Text, View } from 'react-native';

import { CalendarGrid } from './CalendarGrid';
import { colors, cyclePhaseColors, fonts, spacing, type } from '../theme';

const dayMs = 86400000;
const shortDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC'
});
const fullDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

function cycleDays(cycle) {
  const start = Date.parse(cycle.cycle_start_date);
  return Array.from({ length: cycle.cycle_length }, (_, index) => {
    const date = new Date(start + index * dayMs);
    const isoDate = date.toISOString().slice(0, 10);
    const projection = cycle.phase_projections.find(
      ({ start_date, end_date }) => isoDate >= start_date && isoDate <= end_date
    );
    return { date, isoDate, projection, today: index + 1 === cycle.cycle_day };
  });
}

export function CycleRing({ cycle }) {
  const days = cycleDays(cycle);
  const markWidth = 2 * 106 * Math.sin(Math.PI / days.length) + 10;
  const points = days.map((day, index) => {
    const angle = (index / days.length) * Math.PI * 2 - Math.PI / 2;
    return { ...day, index, angle, x: 130 + Math.cos(angle) * 106, y: 130 + Math.sin(angle) * 106 };
  });

  return (
    <View style={styles.overview}>
      <View style={styles.ring}>
        {points.map(({ isoDate, projection, x, y, angle, index }) => {
          const startsPhase = points[index - 1]?.projection?.phase !== projection?.phase;
          const endsPhase =
            points[(index + 1) % points.length]?.projection?.phase !== projection?.phase;
          const width = markWidth - (startsPhase || endsPhase ? 12 : 0);
          return (
            <View
              key={isoDate}
              importantForAccessibility="no"
              style={[
                styles.mark,
                {
                  backgroundColor: cyclePhaseColors[projection?.phase] || colors.figmaBorder,
                  width,
                  left: x - width / 2,
                  top: y - 7,
                  transform: [{ rotate: `${angle + Math.PI / 2}rad` }]
                }
              ]}
            />
          );
        })}
        {points
          .filter(({ today }) => today)
          .map(({ isoDate, x, y }) => (
            <View key={isoDate} style={[styles.currentMark, { left: x - 18, top: y - 18 }]}>
              <Text style={styles.currentDay}>{cycle.cycle_day}</Text>
            </View>
          ))}
        <View style={styles.ringContent}>
          <Text style={styles.total}>Jour</Text>
          <Text accessibilityLabel={`Jour ${cycle.cycle_day}`} style={styles.day}>
            {cycle.cycle_day}
            <Text style={styles.total}>/{cycle.cycle_length}</Text>
          </Text>
          <Text style={styles.phase}>{cycle.current_phase_label}</Text>
        </View>
      </View>
      <View style={styles.legend}>
        {cycle.phase_projections.map(({ label, phase }) => (
          <View key={phase} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: cyclePhaseColors[phase] }]} />
            <Text style={styles.legendText}>{label.replace('Phase ', '')}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.caption}>
        Prochain cycle prévu le {fullDate.format(new Date(cycle.next_cycle_start_date))}.
      </Text>
    </View>
  );
}

export function CycleCalendar({ cycle }) {
  const days = cycleDays(cycle).map((day) => ({
    ...day,
    color: cyclePhaseColors[day.projection?.phase],
    accessibilityLabel: `${fullDate.format(day.date)}, ${day.projection?.label || ''}${day.today ? ', aujourd’hui' : ''}`
  }));

  return (
    <View style={styles.calendar}>
      <Text style={styles.heading}>Ton calendrier</Text>
      <Text style={styles.caption}>
        Du {shortDate.format(days[0].date)} au {shortDate.format(days.at(-1).date)}
      </Text>
      <CalendarGrid days={days} selectedDate={days.find(({ today }) => today)?.isoDate} />
      <Text style={styles.caption}>Dates estimées à partir de tes informations.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overview: { alignItems: 'center', gap: spacing.sm },
  ring: { width: 260, height: 260, alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute', height: 14, borderRadius: 7 },
  currentMark: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.figmaYellow,
    backgroundColor: colors.surface
  },
  currentDay: { color: colors.figmaYellow, fontFamily: fonts.strong, fontSize: 13 },
  ringContent: { width: 184, alignItems: 'center', gap: spacing.xs },
  day: { ...type.figmaTitle, color: colors.figmaText, fontSize: 64, lineHeight: 70 },
  total: { ...type.figmaBody, color: colors.figmaYellow },
  phase: {
    ...type.figmaBody,
    fontFamily: fonts.strong,
    color: colors.figmaText,
    textAlign: 'center'
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { color: colors.figmaText, fontFamily: fonts.body, fontSize: 12 },
  caption: { ...type.figmaBody, color: colors.muted },
  calendar: { gap: spacing.sm },
  heading: { ...type.subtitle, color: colors.figmaText }
});
