import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { ProfileSettingsScreen } from './ProfileSettingsScreen';
import {
  deleteAccount,
  getNotificationSettings,
  getPrivacySettings,
  updatePrivacySettings
} from '../services/userApi';

jest.mock('../services/userApi', () => ({
  deleteAccount: jest.fn(),
  getNotificationSettings: jest.fn(),
  getPrivacySettings: jest.fn(),
  updateNotificationSettings: jest.fn(),
  updatePrivacySettings: jest.fn()
}));

jest.mock('../services/weeklyGoalReminder', () => ({ syncWeeklyGoalReminder: jest.fn() }));

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return { useFocusEffect: (callback) => React.useEffect(callback, [callback]) };
});

describe('ProfileSettingsScreen UI', () => {
  const navigation = { getParent: jest.fn(), navigate: jest.fn(), reset: jest.fn() };
  const onLogout = jest.fn().mockResolvedValue();

  async function openDeletionConfirmation() {
    const view = await render(
      <ProfileSettingsScreen navigation={navigation} onLogout={onLogout} />
    );
    await fireEvent.press(view.getByTestId('delete-account-button'));
  }

  beforeEach(() => {
    jest.clearAllMocks();
    getNotificationSettings.mockResolvedValue({ settings: { enabled: true } });
    getPrivacySettings.mockResolvedValue({
      settings: {
        default_run_visibility: 'private',
        profile_visibility: 'public',
        show_cycle: false,
        show_stats: true
      }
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

it('permet une première configuration privée sans activer implicitement les données sensibles', async () => {
  getNotificationSettings.mockResolvedValue({ settings: { enabled: false } });
  getPrivacySettings.mockRejectedValueOnce(
    Object.assign(new Error('Préférences introuvables'), { code: 'PRIVACY_SETTINGS_NOT_FOUND' })
  );
  const defaults = {
    default_run_visibility: 'private',
    profile_visibility: 'private',
    show_cycle: false,
    show_stats: false
  };
  updatePrivacySettings.mockResolvedValueOnce({ settings: defaults });
  const view = await render(
    <ProfileSettingsScreen navigation={{ goBack: jest.fn() }} onLogout={jest.fn()} />
  );
  const save = await view.findByRole('button', { name: 'Enregistrer ma confidentialité' });
  expect(updatePrivacySettings).not.toHaveBeenCalled();
  await fireEvent.press(save);
  expect(updatePrivacySettings).toHaveBeenCalledWith(defaults);
  expect(await view.findByText('Préférences enregistrées.')).toBeTruthy();
});

it('laisse les notifications accessibles lorsque la confidentialité échoue et permet de réessayer', async () => {
  getNotificationSettings.mockResolvedValue({ settings: { enabled: true } });
  getPrivacySettings
    .mockRejectedValueOnce(new Error('Serveur indisponible'))
    .mockResolvedValueOnce({
      settings: {
        profile_visibility: 'public',
        default_run_visibility: 'private',
        show_cycle: false,
        show_stats: false
      }
    });
  const view = await render(
    <ProfileSettingsScreen navigation={{ goBack: jest.fn() }} onLogout={jest.fn()} />
  );
  expect(await view.findByText('Serveur indisponible')).toBeTruthy();
  expect(view.getByLabelText('Recevoir des notifications')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'Réessayer' }));
  expect(await view.findByLabelText('Profil public')).toBeTruthy();
});

it('préserve les préférences confirmées si une modification échoue', async () => {
  const settings = {
    default_run_visibility: 'followers',
    profile_visibility: 'private',
    show_cycle: false,
    show_stats: true
  };
  getPrivacySettings.mockResolvedValueOnce({ settings });
  getNotificationSettings.mockResolvedValueOnce({ settings: { enabled: false } });
  updatePrivacySettings.mockRejectedValueOnce(new Error('Sauvegarde impossible'));
  const view = await render(
    <ProfileSettingsScreen navigation={{ goBack: jest.fn() }} onLogout={jest.fn()} />
  );
  const toggle = await view.findByLabelText('Afficher mes statistiques');
  await fireEvent(toggle, 'valueChange', false);
  expect(updatePrivacySettings).toHaveBeenCalledWith({ ...settings, show_stats: false });
  expect(await view.findByText('Sauvegarde impossible')).toBeTruthy();
  expect(view.getByLabelText('Afficher mes statistiques').props.value).toBe(true);
});
