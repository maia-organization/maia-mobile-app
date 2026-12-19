import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { PlanningScreen } from './PlanningScreen';
import { createPlannedWorkout, deletePlannedWorkout, getPlanning } from '../services/userApi';

jest.mock('../services/userApi', () => ({
  createPlannedWorkout: jest.fn(),
  deletePlannedWorkout: jest.fn(),
  getPlanning: jest.fn(),
  updatePlannedWorkout: jest.fn(),
  movePlannedWorkout: jest.fn()
}));
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return { useFocusEffect: (callback) => React.useEffect(callback, [callback]) };
});

describe('PlanningScreen UI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getPlanning.mockImplementation(async (week_start) => ({ week_start, sessions: [] }));
  });

  it('charge les semaines du mois puis permet la vue jour', async () => {
    const view = await render(<PlanningScreen />);
    await view.findByRole('button', { name: '+ Ajouter une séance' });
    expect(getPlanning.mock.calls.length).toBeGreaterThanOrEqual(4);
    await fireEvent.press(view.getByRole('radio', { name: 'Jour' }));
    await view.findByRole('button', { name: '+ Ajouter une séance' });
    expect(view.getByRole('radio', { name: 'Jour', selected: true })).toBeTruthy();
  });

  it('planifie une séance du type sélectionné la semaine suivante', async () => {
    createPlannedWorkout.mockResolvedValueOnce({});
    const view = await render(<PlanningScreen />);
    await view.findByRole('button', { name: '+ Ajouter une séance' });
    await fireEvent.press(view.getByRole('radio', { name: 'Semaine' }));
    await view.findByRole('button', { name: '+ Ajouter une séance' });
    await fireEvent.press(view.getByRole('button', { name: 'Semaine suivante' }));
    await view.findByRole('button', { name: '+ Ajouter une séance' });
    const targetDate = getPlanning.mock.calls.at(-1)[0];
    await fireEvent.press(view.getByRole('button', { name: '+ Ajouter une séance' }));
    await fireEvent.changeText(view.getByLabelText('Titre'), 'Ma sortie');
    await fireEvent.changeText(view.getByLabelText('Description'), 'Au parc');
    await fireEvent.changeText(view.getByLabelText('Objectifs'), 'Endurance');
    await fireEvent.changeText(view.getByLabelText('Durée en minutes'), '40');
    await fireEvent.press(view.getByRole('radio', { name: 'Intensité Modérée' }));
    await fireEvent.press(view.getByRole('radio', { name: 'Douce' }));
    expect(view.getByRole('radio', { name: 'Douce', selected: true })).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Planifier la séance' }));
    await waitFor(() =>
      expect(createPlannedWorkout).toHaveBeenCalledWith({
        planned_date: targetDate,
        type: 'gentle',
        title: 'Ma sortie',
        description: 'Au parc',
        objectives: 'Endurance',
        duration: 40,
        intensity: 'moderate'
      })
    );
  });

  it('affiche l’erreur renvoyée si la planification échoue', async () => {
    createPlannedWorkout.mockRejectedValueOnce(new Error('Serveur indisponible'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const view = await render(<PlanningScreen />);
    await fireEvent.press(await view.findByRole('button', { name: '+ Ajouter une séance' }));
    await fireEvent.press(view.getByRole('button', { name: 'Planifier la séance' }));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        'Impossible de planifier la séance',
        'Serveur indisponible'
      )
    );
    alert.mockRestore();
  });

  it('retire la séance après confirmation et rafraîchit la semaine', async () => {
    getPlanning.mockImplementationOnce(async (week_start) => ({
      week_start,
      sessions: [
        {
          id: 'planned-1',
          date: new Date().toISOString().slice(0, 10),
          title: 'Séance douce',
          duration: 20,
          intensity: 'low',
          phase: 'follicular'
        }
      ]
    }));
    deletePlannedWorkout.mockResolvedValueOnce(undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const view = await render(<PlanningScreen />);
    await fireEvent.press(await view.findByLabelText('Modifier Séance douce'));
    const confirm = alert.mock.lastCall[2].find(({ text }) => text === 'Retirer');
    expect(deletePlannedWorkout).not.toHaveBeenCalled();
    await act(async () => confirm.onPress());
    await waitFor(() => expect(view.queryByLabelText('Modifier Séance douce')).toBeNull());
    expect(deletePlannedWorkout).toHaveBeenCalledWith('planned-1');
    expect(getPlanning.mock.calls.length).toBeGreaterThan(5);
    alert.mockRestore();
  });

  it('conserve la séance si sa suppression échoue', async () => {
    getPlanning.mockImplementationOnce(async (week_start) => ({
      week_start,
      sessions: [
        {
          id: 'planned-1',
          date: new Date().toISOString().slice(0, 10),
          title: 'Séance douce',
          duration: 20,
          intensity: 'low',
          phase: 'follicular'
        }
      ]
    }));
    deletePlannedWorkout.mockRejectedValueOnce(new Error('Serveur indisponible'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const view = await render(<PlanningScreen />);
    await fireEvent.press(await view.findByLabelText('Modifier Séance douce'));
    const confirm = alert.mock.lastCall[2].find(({ text }) => text === 'Retirer');
    await act(async () => confirm.onPress());
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith('Impossible de retirer la séance', 'Serveur indisponible')
    );
    expect(view.getByLabelText('Modifier Séance douce')).toBeTruthy();
    alert.mockRestore();
  });
});
