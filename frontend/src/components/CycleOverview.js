import { StyleSheet, Text, View } from 'react-native';

import { colors, cyclePhaseColors, fonts, radius, spacing, type } from '../theme';

const dayMs = 86400000;
const weekdayLabels = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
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
  return (
    <View style={styles.overview}>
      <View style={styles.ring}>
        {days.map(({ isoDate, projection, today }, index) => {
          const angle = (index / days.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <View
              key={isoDate}
              importantForAccessibility="no"
              style={[
                styles.mark,
                {
                  backgroundColor: cyclePhaseColors[projection?.phase] || colors.figmaBorder,
                  left: 112 + Math.cos(angle) * 112,
                  top: 112 + Math.sin(angle) * 112
                },
                today && styles.currentMark
              ]}
            />
          );
        })}
        <View style={styles.ringContent}>
          <Text style={styles.day}>Jour {cycle.cycle_day}</Text>
          <Text style={styles.total}>sur {cycle.cycle_length} jours</Text>
          <Text style={[styles.phase, { color: cyclePhaseColors[cycle.current_phase] }]}>
            {cycle.current_phase_label}
          </Text>
        </View>
      </View>
      <Text style={styles.caption}>
        Prochain cycle prévu le {fullDate.format(new Date(cycle.next_cycle_start_date))}.
      </Text>
    </View>
  );
}

export function CycleCalendar({ cycle }) {
  const days = cycleDays(cycle);
  const offset = (days[0].date.getUTCDay() + 6) % 7;
  const weekCount = Math.ceil((offset + days.length) / 7);

  return (
    <View style={styles.calendar}>
      <Text style={styles.heading}>Calendrier du cycle</Text>
      <Text style={styles.caption}>
        Du {shortDate.format(days[0].date)} au {shortDate.format(days.at(-1).date)}
      </Text>
      <View style={styles.week}>
        {weekdayLabels.map((label) => (
          <Text key={label} style={styles.weekday}>
            {label}
          </Text>
        ))}
      </View>
      {Array.from({ length: weekCount }, (_, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {weekdayLabels.map((label, dayIndex) => {
            const day = days[weekIndex * 7 + dayIndex - offset];
            return (
              <View
                accessible={Boolean(day)}
                accessibilityLabel={
                  day
                    ? `${fullDate.format(day.date)}, ${day.projection?.label || ''}${day.today ? ', aujourd’hui' : ''}`
                    : undefined
                }
                key={label}
                style={[styles.cell, day?.today && styles.todayCell]}
              >
                {day ? (
                  <>
                    <Text style={styles.date}>{day.date.getUTCDate()}</Text>
                    <View
                      style={[
                        styles.phaseDot,
                        {
                          backgroundColor:
                            cyclePhaseColors[day.projection?.phase] || colors.figmaBorder
                        }
                      ]}
                    />
                  </>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
      <Text style={styles.caption}>Dates estimées à partir de tes informations.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overview: { alignItems: 'center', gap: spacing.lg },
  ring: { width: 240, height: 240, alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute', width: 16, height: 16, borderRadius: 8 },
  currentMark: { borderWidth: 3, borderColor: colors.figmaText },
  ringContent: { width: 190, alignItems: 'center', gap: spacing.xs },
  day: { ...type.figmaTitle, color: colors.figmaText, fontSize: 38, lineHeight: 46 },
  total: { ...type.figmaBody, color: colors.muted },
  phase: { ...type.figmaBody, fontFamily: fonts.strong, textAlign: 'center' },
  caption: { ...type.figmaBody, color: colors.muted },
  calendar: { gap: spacing.sm },
  heading: {
    color: colors.figmaText,
    fontFamily: fonts.mediumHeading,
    fontSize: 22,
    lineHeight: 28
  },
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
    minHeight: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.figmaBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },
  todayCell: { borderColor: colors.figmaYellow, backgroundColor: colors.surface },
  date: { color: colors.figmaText, fontFamily: fonts.body, fontSize: 13 },
  phaseDot: { width: 8, height: 8, borderRadius: 4 }
});
