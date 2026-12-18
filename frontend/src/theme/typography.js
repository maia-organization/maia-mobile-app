export const fonts = {
  heading: 'Montserrat_800ExtraBold',
  body: 'Montserrat_500Medium',
  strong: 'Montserrat_700Bold',
  accent: 'SpaceGrotesk_700Bold',
  mediumHeading: 'SpaceGrotesk_500Medium'
};

const heading = { fontFamily: fonts.mediumHeading, fontSize: 30, lineHeight: 36 };
const body = { fontFamily: fonts.body, fontSize: 14, lineHeight: 22.4 };

export const type = {
  figmaTitle: heading,
  figmaBody: body,
  eyebrow: {
    fontFamily: fonts.accent,
    fontSize: 12,
    letterSpacing: 0
  },
  title: heading,
  subtitle: { fontFamily: fonts.mediumHeading, fontSize: 22, lineHeight: 28 },
  body,
  action: {
    fontFamily: fonts.strong,
    fontSize: 14,
    letterSpacing: 0.28,
    lineHeight: 22.4
  }
};
