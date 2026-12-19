import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { BrandButton } from './BrandButton';
import { ProfileAvatar } from './ProfileAvatar';
import { updateProfilePhoto } from '../services/userApi';
import { colors, spacing, type } from '../theme';

export function ProfilePhotoEditor({ name, photo, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const choose = async () => {
    setBusy(true);
    setError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1]
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const size = Math.min(asset.width, asset.height);
      if (!size) throw new Error('Invalid image dimensions');
      const context = ImageManipulator.manipulate(asset.uri);
      try {
        context.crop({
          originX: Math.floor((asset.width - size) / 2),
          originY: Math.floor((asset.height - size) / 2),
          width: size,
          height: size
        });
        context.resize({ width: 256, height: 256 });
        const image = await context.renderAsync();
        try {
          const resized = await image.saveAsync({
            base64: true,
            compress: 0.8,
            format: SaveFormat.JPEG
          });
          if (!resized.base64) throw new Error('Missing image data');
          setDraft(resized.base64);
        } finally {
          image.release();
        }
      } finally {
        context.release();
      }
    } catch {
      setError('Impossible de sélectionner cette photo. Réessaie avec une autre image.');
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    setDraft(undefined);
    setError('');
    setEditing(false);
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      const { user } = await updateProfilePhoto(draft);
      onSaved(user.profilePhoto);
      close();
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setBusy(false);
    }
  };

  if (!editing) {
    return (
      <BrandButton variant="ghost" onPress={() => setEditing(true)}>
        {photo ? 'Modifier ma photo' : 'Ajouter une photo'}
      </BrandButton>
    );
  }
  const preview =
    draft === undefined ? photo : draft === null ? null : `data:image/jpeg;base64,${draft}`;
  return (
    <View style={styles.editor}>
      <View style={styles.preview}>
        <ProfileAvatar name={name} photo={preview} size={112} />
        <Text style={styles.label}>Aperçu de ta photo</Text>
      </View>
      <BrandButton disabled={busy} onPress={() => void choose()} variant="secondary">
        Choisir une photo
      </BrandButton>
      {preview ? (
        <BrandButton
          disabled={busy}
          onPress={() => {
            setDraft(null);
            setError('');
          }}
          variant="ghost"
        >
          Retirer la photo
        </BrandButton>
      ) : null}
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
      <BrandButton disabled={busy || draft === undefined} onPress={() => void save()}>
        {busy ? 'Patiente…' : 'Enregistrer la photo'}
      </BrandButton>
      <BrandButton disabled={busy} onPress={close} variant="ghost">
        Annuler
      </BrandButton>
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { gap: spacing.sm },
  preview: { alignItems: 'center', gap: spacing.sm },
  label: { ...type.body, color: colors.figmaText },
  error: { ...type.body, color: colors.roseLight }
});
