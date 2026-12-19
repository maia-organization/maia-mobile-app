/* global module */
module.exports = ({ config }) => ({
  ...config,
  ...(process.env.GOOGLE_SERVICES_JSON && {
    android: { ...config.android, googleServicesFile: process.env.GOOGLE_SERVICES_JSON }
  }),
  ...(process.env.EAS_PROJECT_ID && {
    extra: { ...config.extra, eas: { projectId: process.env.EAS_PROJECT_ID } }
  }),
  plugins: [
    ...(config.plugins || []),
    ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY
      ? [
          [
            'react-native-maps',
            { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY }
          ]
        ]
      : [])
  ]
});
