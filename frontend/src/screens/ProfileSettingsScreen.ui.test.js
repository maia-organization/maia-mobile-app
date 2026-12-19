import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { syncPushReminders } from '../services/pushReminders';
import { syncWeeklyGoalReminder } from '../services/weeklyGoalReminder';
import { ProfileSettingsScreen } from './ProfileSettingsScreen';
import {
  deleteAccount,
  getNotificationSettings,
  updateNotificationSettings,
  getWeeklyGoal,
  getPrivacySettings,
  updatePrivacySettings
} from '../services/userApi';

jest.mock('../services/userApi', () => ({
  deleteAccount: jest.fn(),
  getNotificationSettings: jest.fn(),
  getWeeklyGoal: jest.fn(),
  getPrivacySettings: jest.fn(),
  updateNotificationSettings: jest.fn(),
  updatePrivacySettings: jest.fn()
}));

jest.mock('../services/pushReminders', () => ({ syncPushReminders: jest.fn() }));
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

describe('rappels quotidiens', () => {
  const settings = {
    enabled: true,
    preferred_time: 23,
    cycle_notifications: false,
    workout_notifications: true,
    social_notifications: false
  };
  const save = { name: 'Enregistrer mes préférences' };
  const renderSettings = () =>
    render(<ProfileSettingsScreen navigation={{}} onLogout={jest.fn()} />);
  beforeEach(() => {
    jest.clearAllMocks();
    getNotificationSettings.mockResolvedValue({ settings });
    getPrivacySettings.mockResolvedValue({ settings: {} });
    updateNotificationSettings.mockImplementation(async (next) => ({ settings: next }));
    getWeeklyGoal.mockResolvedValue({ goal: { reminder_enabled: true } });
    syncPushReminders.mockResolvedValue('active');
  });

  it('passe de 23 h à minuit, active les conseils et conserve le rappel hebdomadaire', async () => {
    const view = await renderSettings();
    await fireEvent.press(await view.findByRole('button', { name: 'Heure suivante' }));
    expect(view.getByText('00 h')).toBeTruthy();
    await fireEvent(view.getByLabelText('Conseils liés à mon cycle'), 'valueChange', true);
    await fireEvent.press(view.getByRole('button', save));
    expect(await view.findByText('Préférences enregistrées.')).toBeTruthy();
    const next = { ...settings, preferred_time: 0, cycle_notifications: true };
    expect(updateNotificationSettings).toHaveBeenCalledWith(next);
    expect(syncPushReminders).toHaveBeenCalledWith(next);
    expect(syncWeeklyGoalReminder).toHaveBeenCalledWith(true);
  });

  it('désactive les notifications de la communauté sans modifier les rappels', async () => {
    getNotificationSettings.mockResolvedValueOnce({
      settings: { ...settings, social_notifications: true }
    });
    const view = await renderSettings();
    await fireEvent(await view.findByLabelText('Communauté'), 'valueChange', false);
    await fireEvent.press(view.getByRole('button', save));
    expect(await view.findByText('Préférences enregistrées.')).toBeTruthy();
    expect(updateNotificationSettings).toHaveBeenCalledWith(settings);
    expect(syncPushReminders).toHaveBeenCalledWith(settings);
  });

  it('désactive les rappels et le sélecteur avec la préférence globale', async () => {
    const view = await renderSettings();
    await fireEvent(await view.findByLabelText('Recevoir des notifications'), 'valueChange', false);
    expect(view.getByRole('button', { name: 'Heure précédente' })).toBeDisabled();
    await fireEvent.press(view.getByRole('button', save));
    expect(await view.findByText('Préférences enregistrées.')).toBeTruthy();
    expect(syncPushReminders).toHaveBeenCalledWith({ ...settings, enabled: false });
    expect(syncWeeklyGoalReminder).toHaveBeenCalledWith(false);
  });

  it('conserve le créneau choisi après une erreur et permet de réessayer', async () => {
    updateNotificationSettings.mockRejectedValueOnce(new Error('Serveur inaccessible'));
    const view = await renderSettings();
    await fireEvent.press(await view.findByRole('button', { name: 'Heure précédente' }));
    await fireEvent.press(view.getByRole('button', save));
    expect(await view.findByText('Serveur inaccessible')).toBeTruthy();
    expect(syncPushReminders).not.toHaveBeenCalled();
    await fireEvent.press(view.getByRole('button', save));
    expect(await view.findByText('Préférences enregistrées.')).toBeTruthy();
    expect(syncPushReminders).toHaveBeenCalledWith({ ...settings, preferred_time: 22 });
  });

  it('distingue le refus de permission et un appareil non synchronisé', async () => {
    syncPushReminders.mockResolvedValueOnce('denied').mockRejectedValueOnce(new Error('offline'));
    const view = await renderSettings();
    await fireEvent.press(await view.findByRole('button', save));
    expect(await view.findByText(/Autorise les notifications/)).toBeTruthy();
    expect(syncWeeklyGoalReminder).toHaveBeenCalledWith(false);
    await fireEvent.press(view.getByRole('button', save));
    expect(await view.findByText(/Impossible de synchroniser/)).toBeTruthy();
  });
});
