import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import * as Location from 'expo-location';

import { SessionScreen } from './SessionScreen';
import { stopSession } from '../services/userApi';

jest.mock('expo-location', () => ({ requestForegroundPermissionsAsync: jest.fn() }));
jest.mock('../services/userApi', () => ({ stopSession: jest.fn() }));

const route = { params: { sessionId: 'session-1' } };

describe('SessionScreen UI', () => {
  const navigation = { replace: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
  });

  it('permet de mettre en pause, reprendre et arrêter une séance', async () => {
    const session = { distance: 0, duration: 10 };
    stopSession.mockResolvedValueOnce({ session });
    const view = await render(<SessionScreen navigation={navigation} route={route} />);
    await view.findByText('GPS indisponible. Ta durée reste suivie.');
    await fireEvent.press(view.getByRole('button', { name: 'Mettre en pause' }));
    expect(view.getByText('SÉANCE EN PAUSE')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Reprendre' }));
    expect(view.getByText('SÉANCE EN COURS')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Arrêter la séance' }));
    await waitFor(() => expect(stopSession).toHaveBeenCalledWith('session-1', [], undefined));
    expect(navigation.replace).toHaveBeenCalledWith('SessionSummary', {
      session,
      sessionId: 'session-1'
    });
  });

  it('conserve la séance ouverte si son enregistrement échoue', async () => {
    stopSession.mockRejectedValueOnce(new Error('Serveur indisponible'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const view = await render(<SessionScreen navigation={navigation} route={route} />);
    await view.findByText('GPS indisponible. Ta durée reste suivie.');
    await fireEvent.press(view.getByRole('button', { name: 'Arrêter la séance' }));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        'Impossible d’enregistrer la séance',
        'Serveur indisponible'
      )
    );
    expect(navigation.replace).not.toHaveBeenCalled();
    expect(view.getByRole('button', { name: 'Arrêter la séance', disabled: false })).toBeTruthy();
    alert.mockRestore();
  });
});

it('guides transitions and sends partial results when stopped early', async () => {
  const steps = [
    { title: 'Échauffement', target_duration: 60 },
    { title: 'Effort', target_distance: 1 },
    { title: 'Récupération', target_duration: 30 }
  ];
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
  stopSession.mockResolvedValue({ session: { steps, step_results: [] } });
  const view = await render(
    <SessionScreen
      navigation={{ replace: jest.fn() }}
      route={{ params: { sessionId: 'structured', steps } }}
    />
  );
  await view.findByText('En cours · 1. Échauffement');
  await fireEvent.press(view.getByRole('button', { name: 'Étape suivante' }));
  expect(view.getByText('En cours · 2. Effort')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'Arrêter la séance' }));
  expect(stopSession).toHaveBeenLastCalledWith(
    'structured',
    [],
    [
      { duration: expect.any(Number), distance: 0, completed: true },
      { duration: expect.any(Number), distance: 0, completed: false }
    ]
  );
});

it('automatically advances at the duration target and freezes progress while paused', async () => {
  jest.useFakeTimers();
  Location.requestForegroundPermissionsAsync.mockResolvedValue({ status: 'denied' });
  const steps = [
    { title: 'Échauffement', target_duration: 2 },
    { title: 'Effort', target_duration: 5 }
  ];
  let view;
  try {
    view = await render(
      <SessionScreen
        navigation={{ replace: jest.fn() }}
        route={{ params: { sessionId: 'auto', steps } }}
      />
    );
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    await fireEvent.press(view.getByRole('button', { name: 'Mettre en pause' }));
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(view.getByText('En cours · 1. Échauffement')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Reprendre' }));
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(view.getByText('En cours · 2. Effort')).toBeTruthy();
  } finally {
    if (view) await view.unmount();
    jest.useRealTimers();
  }
});
