import { WorkoutSteps } from './WorkoutSteps';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { BrandButton } from './BrandButton';
import { deleteSession, getSessionDetail } from '../services/userApi';
import { colors, spacing, type } from '../theme';

export function SessionHistoryDetail({ session, onDeleted }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  useEffect(() => {
    let active = true;
    getSessionDetail(session.id)
      .then((result) => {
        if (active) setDetail(result.session);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session.id, retry]);

  const remove = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteSession(session.id);
    } catch (failure) {
      setDeleteError(failure.message);
      setDeleting(false);
      return;
    }
    onDeleted(session.id);
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator color={colors.honey} accessibilityLabel="Chargement du détail" />
      ) : error ? (
        <>
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
          <BrandButton
            variant="ghost"
            onPress={() => {
              setLoading(true);
              setError('');
              setRetry((value) => value + 1);
            }}
          >
            Réessayer le détail
          </BrandButton>
        </>
      ) : detail ? (
        <>
          <Text style={styles.text}>
            Début : {new Date(detail.start_time).toLocaleString('fr-FR')}
          </Text>
          {detail.end_time ? (
            <Text style={styles.text}>
              Fin : {new Date(detail.end_time).toLocaleString('fr-FR')}
            </Text>
          ) : null}
          <WorkoutSteps steps={detail.steps} results={detail.step_results} />
          <Text style={styles.text}>Ton ressenti</Text>
          {detail.feedback ? (
            Object.entries({
              energy: 'Énergie',
              fatigue: 'Fatigue',
              motivation: 'Motivation',
              pain: 'Douleur'
            }).map(([key, label]) =>
              detail.feedback[key] != null ? (
                <Text key={key} style={styles.text}>
                  {label} : {detail.feedback[key]}/5
                </Text>
              ) : null
            )
          ) : (
            <Text style={styles.text}>Aucun ressenti enregistré.</Text>
          )}
          <Text style={styles.caption}>
            Le tracé, l’allure au kilomètre et le cycle à la date de cette sortie ne sont pas
            enregistrés.
          </Text>
        </>
      ) : null}
      {session.status === 'completed' ? (
        confirming ? (
          <>
            <Text style={styles.text}>
              Supprimer définitivement cette séance ? Son ressenti et la publication associée
              (photos, commentaires et mentions J’aime inclus) seront supprimés. Les statistiques,
              records et la progression de ton objectif seront recalculés. Ton objectif et ton
              planning seront conservés.
            </Text>
            {deleteError ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {deleteError}
              </Text>
            ) : null}
            <BrandButton disabled={deleting} variant="ghost" onPress={() => setConfirming(false)}>
              Annuler
            </BrandButton>
            <BrandButton disabled={deleting} onPress={() => void remove()}>
              {deleting ? 'Suppression…' : 'Confirmer la suppression'}
            </BrandButton>
          </>
        ) : (
          <BrandButton variant="ghost" onPress={() => setConfirming(true)}>
            Supprimer cette séance
          </BrandButton>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md, paddingTop: spacing.md },
  text: { ...type.figmaBody, color: colors.cream },
  caption: { ...type.figmaBody, color: colors.muted, fontSize: 12 },
  error: { ...type.figmaBody, color: colors.rose }
});
