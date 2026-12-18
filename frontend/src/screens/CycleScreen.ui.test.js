import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { CycleScreen } from './CycleScreen';
import { getCycleView, updateCycle } from '../services/userApi';

jest.mock('../services/userApi', () => ({ getCycleView: jest.fn(), updateCycle: jest.fn() }));
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return { useFocusEffect: (callback) => React.useEffect(callback, [callback]) };
});

const cycle = {
  cycle_day: 3,
  cycle_length: 28,
  cycle_start_date: '2026-01-01',
  current_phase: 'menstrual',
  current_phase_label: 'Phase menstruelle',
  next_cycle_start_date: '2026-01-29',
  phase_projections: [
    {
      phase: 'menstrual',
      label: 'Phase menstruelle',
      start_date: '2026-01-01',
      end_date: '2026-01-05'
    },
    {
      phase: 'follicular',
      label: 'Phase folliculaire',
      start_date: '2026-01-06',
      end_date: '2026-01-13'
    },
    {
      phase: 'ovulatory',
      label: 'Phase ovulatoire',
      start_date: '2026-01-14',
      end_date: '2026-01-17'
    },
    { phase: 'luteal', label: 'Phase lutéale', start_date: '2026-01-18', end_date: '2026-01-28' }
  ]
};

describe('CycleScreen UI', () => {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    getCycleView.mockResolvedValue(cycle);
  });

  it('affiche le cycle réel et ouvre la saisie des symptômes', async () => {
    const view = await render(<CycleScreen navigation={navigation} />);
    expect(await view.findByLabelText('Jour 3')).toBeTruthy();
    expect(view.getByLabelText('3 janvier 2026, Phase menstruelle, aujourd’hui')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Ajouter des symptômes' }));
    expect(navigation.navigate).toHaveBeenCalledWith('Symptoms');
    await fireEvent.press(view.getByRole('button', { name: 'Découvrir les contenus' }));
    expect(navigation.navigate).toHaveBeenCalledWith('CycleEducation');
  });

  it('enregistre les modifications du cycle et affiche la confirmation', async () => {
    updateCycle.mockResolvedValue(cycle);
    const view = await render(<CycleScreen navigation={navigation} />);
    await view.findByLabelText('Jour 3');
    await fireEvent.press(view.getByRole('button', { name: 'Modifier le cycle' }));
    await fireEvent.press(view.getByRole('button', { name: 'Mettre à jour mon cycle' }));
    await waitFor(() =>
      expect(updateCycle).toHaveBeenCalledWith({ cycle_length: 28, cycle_start_date: '2026-01-01' })
    );
    expect(
      await view.findByText('Cycle mis à jour. Tes prochaines séances s’adapteront à cette phase.')
    ).toBeTruthy();
  });

  it('affiche une erreur de chargement et permet de réessayer', async () => {
    getCycleView.mockRejectedValueOnce(new Error('Serveur indisponible'));
    const view = await render(<CycleScreen navigation={navigation} />);
    await view.findByText('Serveur indisponible');
    await fireEvent.press(view.getByRole('button', { name: 'Comprendre mon cycle' }));
    expect(navigation.navigate).toHaveBeenCalledWith('CycleEducation');
    await fireEvent.press(view.getByRole('button', { name: 'Réessayer' }));
    expect(await view.findByLabelText('Jour 3')).toBeTruthy();
  });

  it('conserve les informations de cycle en cas d’erreur de sauvegarde', async () => {
    updateCycle.mockRejectedValueOnce(new Error('Sauvegarde impossible'));
    const view = await render(<CycleScreen navigation={navigation} />);
    await view.findByLabelText('Jour 3');
    await fireEvent.press(view.getByRole('button', { name: 'Modifier le cycle' }));
    await fireEvent.press(view.getByRole('button', { name: 'Mettre à jour mon cycle' }));
    expect(await view.findByText('Sauvegarde impossible')).toBeTruthy();
    expect(view.getByLabelText('Jour 3')).toBeTruthy();
  });
});
