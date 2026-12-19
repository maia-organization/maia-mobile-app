jest.mock('../components/RaceGoal', () => ({ RaceGoal: () => null }));
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import {
  deleteSession,
  getProgress,
  getSessionDetail,
  getNotificationSettings,
  getSessionHistory,
  getStats,
  getWeeklyGoal,
  saveWeeklyGoal
} from '../services/userApi';
import { syncWeeklyGoalReminder } from '../services/weeklyGoalReminder';
import { StatsScreen } from './StatsScreen';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect])
}));

jest.mock('../services/userApi', () => ({
  getSessionRoute: jest.fn().mockResolvedValue({ coordinates: [] }),
  deleteSession: jest.fn(),
  getProgress: jest.fn(),
  getSessionDetail: jest.fn(),
  getNotificationSettings: jest.fn(),
  getSessionHistory: jest.fn(),
  getStats: jest.fn(),
  getWeeklyGoal: jest.fn(),
  saveWeeklyGoal: jest.fn()
}));
jest.mock('../services/weeklyGoalReminder', () => ({ syncWeeklyGoalReminder: jest.fn() }));

describe('StatsScreen UI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getProgress.mockResolvedValue({
      current: { total_sessions: 0, total_distance: 0 },
      buckets: [],
      regularity: [],
      distance_change: null,
      records: { longest_distance: null, longest_duration: null, fastest_average_pace: null }
    });
    getSessionDetail.mockResolvedValue({
      session: {
        start_time: '2026-01-03T10:00:00Z',
        end_time: '2026-01-03T10:30:00Z',
        feedback: { energy: 4, fatigue: 2, motivation: null, pain: null }
      }
    });
    getNotificationSettings.mockResolvedValue({
      settings: { enabled: true, workout_notifications: true }
    });
    getStats.mockResolvedValue({ average_distance: 0, total_distance: 0, total_sessions: 0 });
    getSessionHistory.mockResolvedValue({ sessions: [] });
    getWeeklyGoal.mockResolvedValue({ goal: null });
    syncWeeklyGoalReminder.mockResolvedValue(true);
  });

  it('enregistre un objectif hebdomadaire et son rappel', async () => {
    saveWeeklyGoal.mockResolvedValue({
      goal: { current_value: 0, reminder_enabled: true, target_type: 'sessions', target_value: 3 }
    });
    const view = await render(<StatsScreen />);

    await view.findByText('Ton objectif de la semaine');
    await fireEvent.press(view.getByRole('switch', { name: /recevoir un rappel/i }));
    await fireEvent.press(view.getByRole('button', { name: 'Enregistrer mon objectif' }));

    expect(saveWeeklyGoal).toHaveBeenCalledWith({
      reminder_enabled: true,
      target_type: 'sessions',
      target_value: 3
    });
    expect(await view.findByText('0% de ton objectif atteint')).toBeTruthy();
    expect(syncWeeklyGoalReminder).toHaveBeenCalledWith(true);
  });

  it('conserve le formulaire et la saisie si l’enregistrement échoue', async () => {
    saveWeeklyGoal.mockRejectedValueOnce(new Error('Service indisponible.'));
    const view = await render(<StatsScreen />);

    await view.findByText('Ton objectif de la semaine');
    await fireEvent.changeText(view.getByLabelText('Nombre de séances'), '4');
    const save = view.getByRole('button', { name: 'Enregistrer mon objectif' });
    await fireEvent.press(save);

    expect(view.getByText('Service indisponible.')).toBeTruthy();
    expect(view.getByDisplayValue('4')).toBeTruthy();
    expect(syncWeeklyGoalReminder).not.toHaveBeenCalled();
  });

  it('affiche les statistiques chargées', async () => {
    getStats.mockResolvedValueOnce({
      average_distance: 4.25,
      total_distance: 12.5,
      total_sessions: 3
    });

    const view = await render(<StatsScreen />);

    expect(await view.findByText('3')).toBeTruthy();
    expect(view.getByText('12,5 km')).toBeTruthy();
    expect(view.getByText('4,3 km')).toBeTruthy();
  });

  it('ouvre le détail réel d’une séance de l’historique', async () => {
    getSessionDetail.mockResolvedValueOnce({
      session: {
        start_time: '2026-01-03T10:00:00Z',
        feedback: null,
        steps: [{ title: 'Échauffement', target_duration: 60 }],
        step_results: [{ duration: 30, distance: 0.1, completed: false }]
      }
    });
    getSessionHistory.mockResolvedValueOnce({
      sessions: [
        {
          id: 'session-1',
          start_time: '2026-01-03T10:00:00Z',
          duration: 1800,
          distance: 5,
          average_pace: 6,
          status: 'completed',
          type: 'run',
          intensity: 'moderate'
        }
      ]
    });
    const view = await render(<StatsScreen />);

    await fireEvent.press(await view.findByRole('button', { name: /3 janvier 2026.*terminée/ }));
    expect(view.getByText('Course · Modérée')).toBeTruthy();
    expect(view.getByLabelText('Allure moyenne : 6\'00" /km')).toBeTruthy();
    expect(await view.findByText('1. Échauffement')).toBeTruthy();
    expect(view.getByText(/Interrompue/)).toBeTruthy();
  });

  const historySession = {
    id: 'session-1',
    start_time: '2026-01-03T10:00:00Z',
    duration: 1800,
    distance: 5,
    average_pace: 6,
    status: 'completed'
  };

  it('confirme les conséquences, permet d’annuler puis supprime et recharge les totaux', async () => {
    getSessionHistory.mockResolvedValueOnce({ sessions: [historySession] });
    deleteSession.mockResolvedValue({ deleted_session_id: 'session-1' });
    const view = await render(<StatsScreen />);
    await fireEvent.press(await view.findByRole('button', { name: /3 janvier 2026.*terminée/ }));
    expect(await view.findByText('Énergie : 4/5')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Supprimer cette séance' }));
    expect(view.getByText(/Son ressenti et la publication associée/)).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Annuler' }));
    expect(deleteSession).not.toHaveBeenCalled();
    await fireEvent.press(view.getByRole('button', { name: 'Supprimer cette séance' }));
    await fireEvent.press(view.getByRole('button', { name: 'Confirmer la suppression' }));
    expect(await view.findByText('Séance supprimée.')).toBeTruthy();
    await waitFor(() => expect(getStats).toHaveBeenCalledTimes(2));
    expect(getWeeklyGoal).toHaveBeenCalledTimes(2);
    expect(getProgress).toHaveBeenCalledTimes(2);
    expect(view.queryByRole('button', { name: /3 janvier 2026.*terminée/ })).toBeNull();
    expect(deleteSession).toHaveBeenCalledWith('session-1');
  });

  it('conserve la séance et permet de réessayer après une erreur de suppression', async () => {
    getSessionHistory.mockResolvedValue({ sessions: [historySession] });
    deleteSession
      .mockRejectedValueOnce(new Error('Suppression indisponible.'))
      .mockResolvedValueOnce({});
    const view = await render(<StatsScreen />);
    await fireEvent.press(await view.findByRole('button', { name: /3 janvier 2026.*terminée/ }));
    await fireEvent.press(view.getByRole('button', { name: 'Supprimer cette séance' }));
    await fireEvent.press(view.getByRole('button', { name: 'Confirmer la suppression' }));
    expect(await view.findByText('Suppression indisponible.')).toBeTruthy();
    expect(getStats).toHaveBeenCalledTimes(1);
    await fireEvent.press(view.getByRole('button', { name: 'Confirmer la suppression' }));
    expect(await view.findByText('Séance supprimée.')).toBeTruthy();
  });

  it('charge les anciennes séances par pages et conserve l’historique en cas d’erreur', async () => {
    getSessionHistory
      .mockResolvedValueOnce({
        sessions: Array.from({ length: 50 }, (_, index) => ({
          ...historySession,
          id: `session-${index}`
        }))
      })
      .mockRejectedValueOnce(new Error('Historique indisponible.'))
      .mockResolvedValueOnce({ sessions: [] });
    const view = await render(<StatsScreen />);
    await fireEvent.press(await view.findByRole('button', { name: 'Voir plus de séances' }));
    expect(await view.findByText('Historique indisponible.')).toBeTruthy();
    expect(getSessionHistory).toHaveBeenLastCalledWith(50);
    expect(view.getAllByRole('button', { name: /3 janvier 2026.*terminée/ })).toHaveLength(50);
    await fireEvent.press(view.getByRole('button', { name: 'Voir plus de séances' }));
    await waitFor(() =>
      expect(view.queryByRole('button', { name: 'Voir plus de séances' })).toBeNull()
    );
  });

  it('signale un échec du rafraîchissement après suppression sans réafficher les anciens totaux', async () => {
    getSessionHistory.mockResolvedValueOnce({ sessions: [historySession] });
    getStats
      .mockResolvedValueOnce({ total_sessions: 1, total_distance: 5, average_distance: 5 })
      .mockRejectedValueOnce(new Error('Totaux indisponibles.'));
    deleteSession.mockResolvedValueOnce({});
    const view = await render(<StatsScreen />);
    await fireEvent.press(await view.findByRole('button', { name: /3 janvier 2026.*terminée/ }));
    await fireEvent.press(view.getByRole('button', { name: 'Supprimer cette séance' }));
    await fireEvent.press(view.getByRole('button', { name: 'Confirmer la suppression' }));
    expect(await view.findByText('Totaux indisponibles.')).toBeTruthy();
    expect(view.getByText('Séance supprimée.')).toBeTruthy();
    expect(view.queryByText('Distance totale')).toBeNull();
    await fireEvent.press(view.getByRole('button', { name: 'Réessayer' }));
    expect(
      await view.findByText('Tes séances apparaîtront ici après ta première sortie.')
    ).toBeTruthy();
  });

  it('gère les erreurs des progrès et du détail, puis charge la période choisie', async () => {
    getProgress.mockRejectedValueOnce(new Error('Progrès indisponibles.'));
    getSessionHistory.mockResolvedValue({ sessions: [historySession] });
    getSessionDetail.mockRejectedValueOnce(new Error('Détail indisponible.'));
    const view = await render(<StatsScreen />);
    expect(await view.findByText('Progrès indisponibles.')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Réessayer les progrès' }));
    expect(await view.findByText('Aucune séance terminée sur cette période.')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Mois' }));
    await waitFor(() => expect(getProgress).toHaveBeenLastCalledWith('month'));
    await fireEvent.press(view.getByRole('button', { name: /3 janvier 2026.*terminée/ }));
    expect(await view.findByText('Détail indisponible.')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Réessayer le détail' }));
    expect(await view.findByText('Énergie : 4/5')).toBeTruthy();
  });

  it('affiche une erreur réseau et permet de relancer le chargement', async () => {
    getStats
      .mockRejectedValueOnce(new Error("Impossible de joindre l'API Maïa."))
      .mockResolvedValueOnce({
        average_distance: 5,
        total_distance: 5,
        total_sessions: 1
      });

    const view = await render(<StatsScreen />);

    expect(await view.findByText("Impossible de joindre l'API Maïa.")).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => expect(view.getByText('1')).toBeTruthy());
    expect(getStats).toHaveBeenCalledTimes(2);
  });
});
