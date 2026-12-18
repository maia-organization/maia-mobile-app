import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { PlanningScreen } from './PlanningScreen';
import { createPlannedWorkout, deletePlannedWorkout, getPlanning } from '../services/userApi';

jest.mock('../services/userApi', () => ({
  createPlannedWorkout: jest.fn(),
  deletePlannedWorkout: jest.fn(),
  getPlanning: jest.fn(),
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

  it('planifie une séance du type sélectionné la semaine suivante', async () => {
    createPlannedWorkout.mockResolvedValueOnce({});
    const view = await render(<PlanningScreen />);
    await waitFor(() => expect(getPlanning).toHaveBeenCalledTimes(1));
    await fireEvent.press(view.getByRole('button', { name: 'Semaine suivante' }));
    await waitFor(() => expect(getPlanning).toHaveBeenCalledTimes(2));
    await fireEvent.press(view.getByRole('radio', { name: 'Douce' }));
    expect(view.getByRole('radio', { name: 'Douce', selected: true })).toBeTruthy();
    await fireEvent.press(
      view.getAllByRole('button', { name: '+ Ajouter une séance', disabled: false })[0]
    );
    await waitFor(() =>
      expect(createPlannedWorkout).toHaveBeenCalledWith({
        planned_date: getPlanning.mock.calls[1][0],
        type: 'gentle'
      })
    );
  });

  it('affiche l’erreur renvoyée si la planification échoue', async () => {
    createPlannedWorkout.mockRejectedValueOnce(new Error('Serveur indisponible'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const view = await render(<PlanningScreen />);
    await waitFor(() => expect(getPlanning).toHaveBeenCalledTimes(1));
    await fireEvent.press(
      view.getAllByRole('button', { name: '+ Ajouter une séance', disabled: false })[0]
    );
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
          date: week_start,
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
    expect(getPlanning).toHaveBeenCalledTimes(2);
    alert.mockRestore();
  });

  it('conserve la séance si sa suppression échoue', async () => {
    getPlanning.mockImplementationOnce(async (week_start) => ({
      week_start,
      sessions: [
        {
          id: 'planned-1',
          date: week_start,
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
