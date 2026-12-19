import { useEffect, useState } from 'react';
import { Text, View, Alert } from 'react-native';
import { RouteMap } from './RouteMap';
import { BrandButton } from './BrandButton';
import { getSessionRoute, deleteSessionRoute } from '../services/userApi';
import { colors } from '../theme';
export function SessionRoute({ sessionId }) {
  const [coordinates, setCoordinates] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    getSessionRoute(sessionId)
      .then((result) => {
        if (active) setCoordinates(result.coordinates);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId, attempt]);
  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await deleteSessionRoute(sessionId);
      setCoordinates([]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View>
      {busy ? (
        <Text style={{ color: colors.figmaText }}>Chargement du trajet…</Text>
      ) : (
        <RouteMap coordinates={coordinates} />
      )}
      {!!error && (
        <>
          <Text accessibilityRole="alert" style={{ color: colors.roseLight }}>
            {error}
          </Text>
          <BrandButton
            onPress={() => {
              setError('');
              setBusy(true);
              setAttempt((n) => n + 1);
            }}
          >
            Réessayer
          </BrandButton>
        </>
      )}
      {!!coordinates.length && (
        <>
          <Text style={{ color: colors.figmaText }}>
            Ton trajet est conservé jusqu’à sa suppression ou celle de ton compte. Le supprimer le
            retire aussi des publications.
          </Text>
          <BrandButton
            disabled={busy}
            variant="ghost"
            onPress={() =>
              Alert.alert(
                'Supprimer le trajet ?',
                'Cette suppression est définitive et retire aussi le tracé des publications.',
                [
                  { text: 'Annuler', style: 'cancel' },
                  { text: 'Supprimer', style: 'destructive', onPress: () => void remove() }
                ]
              )
            }
          >
            Supprimer mon trajet
          </BrandButton>
        </>
      )}
    </View>
  );
}
