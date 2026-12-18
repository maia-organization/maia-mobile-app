import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { BrandButton } from './BrandButton';
import { colors, radius, spacing, type } from '../theme';

const MAX_PHOTOS = 3;
const MAX_PHOTO_LENGTH = 300000;

async function preparePhoto(asset) {
  const context = ImageManipulator.manipulate(asset.uri);
  try {
    if (Math.max(asset.width, asset.height) > 720) {
      context.resize(asset.width >= asset.height ? { width: 720 } : { height: 720 });
    }
    const image = await context.renderAsync();
    try {
      const saved = await image.saveAsync({
        base64: true,
        compress: 0.65,
        format: SaveFormat.JPEG
      });
      if (!saved.base64 || saved.base64.length > MAX_PHOTO_LENGTH)
        throw new Error('Photo trop volumineuse.');
      return saved.base64;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

export function PostPhotosEditor({ photos, onChange, busy, onBusyChange, disabled }) {
  const [error, setError] = useState('');
  const nextId = useRef(0);
  const remaining = MAX_PHOTOS - photos.length;
  const locked = busy || disabled;

  const choose = async (camera) => {
    if (locked || remaining <= 0) return;
    onBusyChange(true);
    setError('');
    try {
      let result;
      if (camera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          setError('Autorise l’accès à l’appareil photo dans tes réglages.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: true,
          selectionLimit: remaining
        });
      }
      if (result.canceled) return;
      if (result.assets.length > remaining) {
        setError(`Tu peux ajouter encore ${remaining} photo(s).`);
        return;
      }
      const next = [];
      for (const asset of result.assets) {
        const base64 = await preparePhoto(asset);
        next.push({ id: ++nextId.current, base64 });
      }
      onChange([...photos, ...next]);
    } catch {
      setError('Impossible de préparer ces photos. Réessaie avec une autre image.');
    } finally {
      onBusyChange(false);
    }
  };

  return (
    <View style={styles.editor}>
      <Text style={styles.label}>
        Photos ({photos.length}/{MAX_PHOTOS})
      </Text>
      {photos.map((photo, index) => (
        <View key={photo.id} style={styles.preview}>
          <Image
            accessibilityLabel={`Aperçu photo ${index + 1}`}
            cachePolicy="none"
            contentFit="contain"
            source={{ uri: `data:image/jpeg;base64,${photo.base64}` }}
            style={styles.image}
          />
          <BrandButton
            variant="ghost"
            compact
            disabled={locked}
            onPress={() => {
              onChange(photos.filter((item) => item.id !== photo.id));
              setError('');
            }}
          >
            Retirer la photo {index + 1}
          </BrandButton>
        </View>
      ))}
      <BrandButton
        variant="secondary"
        disabled={locked || remaining === 0}
        onPress={() => void choose(false)}
      >
        {busy ? 'Préparation…' : 'Ajouter des photos'}
      </BrandButton>
      {Platform.OS !== 'web' && (
        <BrandButton
          variant="ghost"
          disabled={locked || remaining === 0}
          onPress={() => void choose(true)}
        >
          Prendre une photo
        </BrandButton>
      )}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { gap: spacing.sm },
  label: { ...type.body, color: colors.figmaText },
  preview: { gap: spacing.xs },
  image: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.md,
    backgroundColor: colors.surface
  },
  error: { ...type.body, color: colors.roseLight }
});
