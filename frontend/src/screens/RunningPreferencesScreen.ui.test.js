import { render, fireEvent } from '@testing-library/react-native';
import { RunningPreferencesScreen } from './RunningPreferencesScreen';
import { getRunningPreferences, saveRunningPreferences } from '../services/userApi';
jest.mock('../services/userApi', () => ({
  getRunningPreferences: jest.fn(),
  saveRunningPreferences: jest.fn()
}));
beforeEach(() => {
  jest.clearAllMocks();
  getRunningPreferences.mockResolvedValue({ preferences: null });
});
it('prepares the program and waits for acknowledgement before opening sessions', async () => {
  saveRunningPreferences.mockResolvedValue({ program: ['2026-12-21'] });
  const navigation = { popTo: jest.fn() };
  const view = await render(<RunningPreferencesScreen navigation={navigation} />);
  await view.findByText('Préparer mon programme');
  await fireEvent.changeText(view.getByLabelText('Chrono 5 km en minutes (facultatif)'), '28');
  await fireEvent.press(view.getByText('Préparer mon programme'));
  expect(await view.findByText('Ton programme est prêt')).toBeTruthy();
  expect(saveRunningPreferences).toHaveBeenCalledWith({
    days: [1, 3, 6],
    frequency: 3,
    duration: 30,
    five_k: 1680,
    ten_k: null
  });
  expect(navigation.popTo).not.toHaveBeenCalled();
  await fireEvent.press(view.getByText('Accéder à mes séances'));
  expect(navigation.popTo).toHaveBeenCalled();
});
it('keeps preferences after a server error', async () => {
  saveRunningPreferences.mockRejectedValue(new Error('Serveur indisponible'));
  const view = await render(<RunningPreferencesScreen navigation={{}} />);
  await fireEvent.press(await view.findByText('Préparer mon programme'));
  expect(await view.findByText('Serveur indisponible')).toBeTruthy();
  expect(view.getByDisplayValue('30')).toBeTruthy();
});
it('retries failed loading', async () => {
  getRunningPreferences.mockRejectedValueOnce(new Error('Réseau indisponible'));
  const view = await render(<RunningPreferencesScreen navigation={{}} />);
  await fireEvent.press(await view.findByText('Réessayer'));
  expect(await view.findByText('Préparer mon programme')).toBeTruthy();
});

it('confirms the ready program before leaving registration', async () => {
  saveRunningPreferences.mockResolvedValue({ program: ['2026-12-21'] });
  const navigation = { reset: jest.fn() };
  const view = await render(
    <RunningPreferencesScreen navigation={navigation} route={{ params: { onboarding: true } }} />
  );
  expect(view.queryByText('Retour')).toBeNull();
  await fireEvent.press(await view.findByText('Préparer mon programme'));
  await view.findByText('Ton programme est prêt');
  expect(navigation.reset).not.toHaveBeenCalled();
  await fireEvent.press(view.getByText('Accéder à mes séances'));
  expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'MainTabs' }] });
});
