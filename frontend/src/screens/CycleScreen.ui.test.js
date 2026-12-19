import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { CycleScreen } from './CycleScreen';
import {
  getCycleContext,
  getCycleView,
  removeMood,
  saveMood,
  updateCycle,
  updateCycleContext
} from '../services/userApi';

jest.mock('../services/userApi', () => ({
  getCycleView: jest.fn(),
  updateCycle: jest.fn(),
  getCycleContext: jest.fn(),
  updateCycleContext: jest.fn(),
  saveMood: jest.fn(),
  removeMood: jest.fn()
}));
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
    getCycleContext.mockResolvedValue({
      consent: false,
      period_length: null,
      regularity: null,
      entries: []
    });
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

  it('laisse le cycle consultable si le journal ne charge pas, puis permet de réessayer', async () => {
    getCycleContext.mockRejectedValueOnce(new Error('Suivi indisponible'));
    const view = await render(<CycleScreen navigation={navigation} />);
    expect(await view.findByText('Suivi indisponible')).toBeTruthy();
    expect(view.getByLabelText('Jour 3')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Réessayer le suivi' }));
    expect(await view.findByRole('button', { name: 'J’accepte ce suivi facultatif' })).toBeTruthy();
  });

  it('active le suivi, enregistre les caractéristiques et actualise les projections', async () => {
    updateCycleContext.mockResolvedValueOnce({
      consent: true,
      period_length: null,
      regularity: null
    });
    const view = await render(<CycleScreen navigation={navigation} />);
    await fireEvent.press(
      await view.findByRole('button', { name: 'J’accepte ce suivi facultatif' })
    );
    await view.findByText('Comment te sens-tu ?');
    await fireEvent.press(view.getByRole('button', { name: 'Préciser mon cycle' }));
    await fireEvent.changeText(
      view.getByLabelText('Durée habituelle des règles (facultatif)'),
      '7'
    );
    await fireEvent.press(view.getByRole('button', { name: 'Irrégulier' }));
    updateCycleContext.mockResolvedValueOnce({
      consent: true,
      period_length: 7,
      regularity: 'irregular'
    });
    getCycleView.mockResolvedValueOnce({ ...cycle, projection_uncertainty: 'higher' });
    await fireEvent.press(view.getByRole('button', { name: 'Enregistrer les caractéristiques' }));
    expect(updateCycleContext).toHaveBeenLastCalledWith({
      period_length: 7,
      regularity: 'irregular'
    });
    expect(
      await view.findByText(
        'Ton cycle est irrégulier. Les dates et phases estimées peuvent davantage varier.'
      )
    ).toBeTruthy();
  });

  it('modifie puis retire une humeur et affiche les erreurs serveur', async () => {
    const date = '2026-01-03';
    getCycleContext.mockResolvedValue({
      consent: true,
      period_length: null,
      regularity: null,
      entries: [{ date, mood: 2 }]
    });
    const view = await render(<CycleScreen navigation={navigation} />);
    await fireEvent.press(await view.findByRole('button', { name: 'Voir mon journal' }));
    await fireEvent.press(view.getByRole('button', { name: 'Modifier mon humeur du 03/01/2026' }));
    expect(view.getByRole('button', { name: 'Mal', selected: true })).toBeTruthy();
    saveMood.mockRejectedValueOnce(new Error('Humeur non enregistrée'));
    await fireEvent.press(view.getByRole('button', { name: 'Bien' }));
    expect(await view.findByText('Humeur non enregistrée')).toBeTruthy();
    expect(view.getByRole('button', { name: 'Mal', selected: true })).toBeTruthy();
    saveMood.mockResolvedValueOnce({ date, mood: 4 });
    await fireEvent.press(view.getByRole('button', { name: 'Bien' }));
    expect(saveMood).toHaveBeenLastCalledWith(date, 4);
    expect(await view.findByRole('button', { name: 'Bien', selected: true })).toBeTruthy();
    removeMood.mockRejectedValueOnce(new Error('Retrait impossible'));
    await fireEvent.press(view.getByRole('button', { name: 'Retirer mon humeur du 03/01/2026' }));
    expect(await view.findByText('Retrait impossible')).toBeTruthy();
    removeMood.mockResolvedValueOnce({ date });
    await fireEvent.press(view.getByRole('button', { name: 'Retirer mon humeur du 03/01/2026' }));
    expect(await view.findByText('Aucune humeur enregistrée.')).toBeTruthy();
  });

  it('retire le consentement après confirmation et conserve les données en cas d’erreur', async () => {
    getCycleContext.mockResolvedValue({
      consent: true,
      period_length: 6,
      regularity: null,
      entries: []
    });
    const view = await render(<CycleScreen navigation={navigation} />);
    await fireEvent.press(await view.findByRole('button', { name: 'Retirer mon accord' }));
    updateCycleContext.mockRejectedValueOnce(new Error('Erreur de retrait'));
    await fireEvent.press(view.getByRole('button', { name: 'Confirmer le retrait' }));
    expect(await view.findByText('Erreur de retrait')).toBeTruthy();
    updateCycleContext.mockResolvedValueOnce({
      consent: false,
      period_length: null,
      regularity: null
    });
    await fireEvent.press(view.getByRole('button', { name: 'Confirmer le retrait' }));
    expect(await view.findByRole('button', { name: 'J’accepte ce suivi facultatif' })).toBeTruthy();
  });
});
