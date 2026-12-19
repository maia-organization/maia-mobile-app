import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { getCycleView, getProfile } from '../services/userApi';
import { CycleEducationScreen } from './CycleEducationScreen';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn()
}));
jest.mock('../services/userApi', () => ({ getCycleView: jest.fn(), getProfile: jest.fn() }));

const navigation = { goBack: jest.fn() };
const addMenstrual = { name: 'Ajouter aux favoris · Phase menstruelle' };
const removeMenstrual = { name: 'Retirer des favoris · Phase menstruelle' };

beforeEach(() => {
  jest.clearAllMocks();
  getProfile.mockResolvedValue({ user: { id: 'user-1' } });
  getCycleView.mockResolvedValue({
    cycle_day: 16,
    current_phase: 'ovulatory',
    current_phase_label: 'Phase ovulatoire'
  });
  AsyncStorage.getItem.mockResolvedValue(null);
  AsyncStorage.setItem.mockResolvedValue(undefined);
});

it('présente les quatre phases, met en évidence la phase estimée et retrouve un favori', async () => {
  const view = await render(<CycleEducationScreen navigation={navigation} />);

  expect(await view.findByText('Jour 16 · Phase ovulatoire estimée')).toBeTruthy();
  expect(view.getByText('Phase menstruelle')).toBeTruthy();
  expect(view.getByText('Phase folliculaire')).toBeTruthy();
  expect(view.getByText('Phase lutéale')).toBeTruthy();
  expect(view.getByText('Ta phase estimée')).toBeTruthy();

  await fireEvent.press(view.getByRole('button', addMenstrual));
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'maia.cycle-education.favorites.user-1',
    '["menstrual"]'
  );
  expect(view.getByRole('button', removeMenstrual)).toBeTruthy();
  await view.unmount();

  AsyncStorage.getItem.mockResolvedValue('["menstrual"]');
  const reopened = await render(<CycleEducationScreen navigation={navigation} />);
  expect(await reopened.findByRole('button', removeMenstrual)).toBeTruthy();
});

it('laisse les fiches accessibles quand le réseau échoue et récupère la phase après un nouvel essai', async () => {
  getCycleView.mockRejectedValueOnce(new Error('Réseau indisponible'));
  getProfile.mockRejectedValueOnce(new Error('Réseau indisponible'));
  const view = await render(<CycleEducationScreen navigation={navigation} />);

  expect(
    await view.findByText('Impossible de récupérer la phase estimée de ton cycle.')
  ).toBeTruthy();
  expect(view.getByText('Phase menstruelle')).toBeTruthy();
  expect(view.getByRole('button', addMenstrual)).toBeDisabled();
  await fireEvent.press(view.getByRole('button', { name: 'Réessayer' }));
  expect(await view.findByText('Jour 16 · Phase ovulatoire estimée')).toBeTruthy();
  await waitFor(() => expect(view.getByRole('button', addMenstrual)).toBeEnabled());
});

it('conserve le favori initial si le stockage échoue', async () => {
  AsyncStorage.setItem.mockRejectedValue(new Error('Stockage indisponible'));
  const view = await render(<CycleEducationScreen navigation={navigation} />);
  await waitFor(() => expect(view.getByRole('button', addMenstrual)).toBeEnabled());
  await fireEvent.press(view.getByRole('button', addMenstrual));
  expect(await view.findByText('Impossible de charger ou d’enregistrer tes favoris.')).toBeTruthy();
  expect(view.getByRole('button', addMenstrual)).toBeEnabled();
});

it('revient à l’écran du cycle', async () => {
  const view = await render(<CycleEducationScreen navigation={navigation} />);
  await fireEvent.press(view.getByRole('button', { name: 'Retour à mon cycle' }));
  expect(navigation.goBack).toHaveBeenCalledTimes(1);
});

it('présente la recommandation de la phase estimée en premier depuis le rappel', async () => {
  const view = await render(
    <CycleEducationScreen navigation={navigation} route={{ params: { currentFirst: true } }} />
  );
  await view.findByText('Ta phase estimée');
  expect(view.getAllByText(/^Phase /)[0]).toHaveTextContent('Phase ovulatoire');
});
