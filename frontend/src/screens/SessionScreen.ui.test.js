import { fireEvent, render, waitFor } from '@testing-library/react-native';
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
    await waitFor(() => expect(stopSession).toHaveBeenCalledWith('session-1', []));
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
