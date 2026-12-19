import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, fonts } from '../theme';

export function ProfileAvatar({ name, photo, size = 40 }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  const initials =
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'M';

  return (
    <View
      accessible={false}
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
    >
      {photo && photo !== failedPhoto ? (
        <Image
          accessibilityLabel="Photo de profil"
          cachePolicy="none"
          contentFit="cover"
          onError={() => setFailedPhoto(photo)}
          source={{ uri: photo }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.rose20,
    justifyContent: 'center',
    overflow: 'hidden'
  },
  initials: { color: colors.ink, fontFamily: fonts.strong }
});
