import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { ProfileScreen } from './ProfileScreen';
import {
  deleteAccount,
  getNotificationSettings,
  getPrivacySettings,
  getProfile
} from '../services/userApi';

jest.mock('../services/userApi', () => ({
  deleteAccount: jest.fn(),
  getNotificationSettings: jest.fn(),
  getPrivacySettings: jest.fn(),
  getProfile: jest.fn(),
  updateNotificationSettings: jest.fn(),
  updatePrivacySettings: jest.fn()
}));

jest.mock('../services/weeklyGoalReminder', () => ({ syncWeeklyGoalReminder: jest.fn() }));

jest.mock('@react-navigation/native', () => {
  const React = require('react');

  return {
    useFocusEffect: (callback) => React.useEffect(callback, [callback])
  };
});

const profile = {
  birthdate: '1995-04-12',
  cycleLength: 28,
  cycleStartDate: '2026-09-20',
  email: 'maia@example.com',
  goal: 'regularite',
  height: 165,
  level: 'debutante',
  name: 'Maïa',
  weight: 60
};

describe('ProfileScreen UI', () => {
  const navigation = { getParent: jest.fn(), navigate: jest.fn(), reset: jest.fn() };
  const onLogout = jest.fn().mockResolvedValue();

  async function openDeletionConfirmation() {
    let resolveProfile;
    const profileRequest = new Promise((resolve) => {
      resolveProfile = resolve;
    });
    getProfile.mockReturnValueOnce(profileRequest);
    const view = await render(<ProfileScreen navigation={navigation} onLogout={onLogout} />);

    await act(async () => resolveProfile({ user: profile }));
    await fireEvent.press(view.getByTestId('delete-account-button'));
  }

  beforeEach(() => {
    jest.clearAllMocks();
    getNotificationSettings.mockResolvedValue({ settings: { enabled: true } });
    getPrivacySettings.mockResolvedValue({
      settings: { profile_visibility: 'public', show_cycle: false, show_stats: true }
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('demande confirmation, supprime le compte puis déconnecte l’utilisatrice', async () => {
    deleteAccount.mockResolvedValue({ message: 'Compte supprimé.' });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    await openDeletionConfirmation();

    expect(alert).toHaveBeenLastCalledWith(
      'Supprimer ton compte ?',
      expect.any(String),
      expect.arrayContaining([expect.objectContaining({ text: 'Supprimer' })])
    );
    expect(deleteAccount).not.toHaveBeenCalled();

    const confirm = alert.mock.lastCall[2].find(({ text }) => text === 'Supprimer');
    await act(async () => confirm.onPress());

    expect(deleteAccount).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenLastCalledWith(
      'Compte supprimé',
      expect.any(String),
      expect.arrayContaining([expect.objectContaining({ text: 'OK' })])
    );
    expect(onLogout).not.toHaveBeenCalled();

    const acknowledge = alert.mock.lastCall[2].find(({ text }) => text === 'OK');
    await act(async () => acknowledge.onPress());

    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Welcome' }] });
  });

  it('affiche l’erreur renvoyée par la suppression', async () => {
    deleteAccount.mockRejectedValue(new Error('La suppression est indisponible.'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    await openDeletionConfirmation();

    const confirm = alert.mock.lastCall[2].find(({ text }) => text === 'Supprimer');
    await act(async () => confirm.onPress());

    expect(alert).toHaveBeenLastCalledWith(
      'Impossible de supprimer le compte',
      'La suppression est indisponible.'
    );
    expect(onLogout).not.toHaveBeenCalled();
    expect(navigation.reset).not.toHaveBeenCalled();
  });
});
