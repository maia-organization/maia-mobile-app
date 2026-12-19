import { Text, View, Linking } from 'react-native';
import { BrandButton } from './BrandButton';
import { colors } from '../theme';
export function RouteMap({ coordinates = [] }) {
  const last = coordinates.at(-1);
  return (
    <View>
      <Text style={{ color: colors.figmaText }}>
        {last
          ? `Trajet enregistré : ${coordinates.length} positions. Carte disponible dans l’application mobile.`
          : 'GPS indisponible : aucun trajet enregistré. La durée reste disponible.'}
      </Text>
      {last && (
        <BrandButton
          variant="ghost"
          onPress={() =>
            void Linking.openURL(
              `https://www.openstreetmap.org/?mlat=${last.lat}&mlon=${last.lng}#map=15/${last.lat}/${last.lng}`
            ).catch(() => {})
          }
        >
          Voir la dernière position sur la carte
        </BrandButton>
      )}
    </View>
  );
}
