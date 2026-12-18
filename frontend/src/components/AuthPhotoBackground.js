import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme';

const runnerPhoto = require('../../assets/figma/login-background.jpg');

export function AuthPhotoBackground({ children, source = runnerPhoto, gradient = false }) {
  return (
    <View style={styles.background}>
      <Image accessible={false} source={source} style={styles.photo} resizeMode="cover" />
      {gradient ? (
        <LinearGradient
          colors={['rgba(0,0,0,0.16)', 'rgba(0,0,0,0.16)', 'rgba(0,0,0,0.74)', 'rgba(0,0,0,0.86)']}
          locations={[0, 0.5, 0.7, 1]}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <SafeAreaView style={[styles.content, !gradient && styles.overlay]}>{children}</SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, backgroundColor: colors.ink },
  photo: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  content: { flex: 1, position: 'relative', zIndex: 1 },
  overlay: { backgroundColor: 'rgba(0,0,0,0.35)' }
});
