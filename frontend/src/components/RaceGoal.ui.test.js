import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { RaceGoal } from './RaceGoal';
import { deleteRaceGoal, getRaceGoal, saveRaceGoal } from '../services/userApi';
jest.mock('../services/userApi', () => ({
  getRaceGoal: jest.fn(),
  saveRaceGoal: jest.fn(),
  deleteRaceGoal: jest.fn()
}));
const goal = {
  name: 'Mon 10 km',
  distance: 10,
  race_date: '2027-03-01',
  available_days: [2, 4, 7],
  target_time: null,
  plan: {
    progress_percent: 5,
    completed_sessions: 1,
    planned_sessions: 20,
    workouts: [],
    estimate_seconds: null,
    estimate_explanation: 'Données insuffisantes.',
    explanation: 'Plan indicatif.'
  }
};
beforeEach(() => {
  jest.clearAllMocks();
  saveRaceGoal.mockReset();
  deleteRaceGoal.mockReset();
  getRaceGoal.mockReset();
  getRaceGoal.mockResolvedValue({ goal: null });
});
async function fill(view) {
  await fireEvent.press(await view.findByRole('button', { name: 'Définir une course' }));
  await fireEvent.changeText(view.getByLabelText('Course cible'), 'Mon 10 km');
  await fireEvent.changeText(view.getByLabelText('Distance cible (km)'), '10');
  await fireEvent.changeText(view.getByLabelText('Date de course (AAAA-MM-JJ)'), '2027-03-01');
}
it('creates, edits and removes a race while showing its plan', async () => {
  saveRaceGoal.mockResolvedValue({ goal });
  deleteRaceGoal.mockResolvedValue({ goal: null });
  const view = await render(<RaceGoal />);
  await fill(view);
  await fireEvent.press(view.getByRole('button', { name: 'Lundi' }));
  await fireEvent.press(view.getByRole('button', { name: 'Enregistrer la course' }));
  await view.findByText('Plan indicatif.');
  expect(saveRaceGoal).toHaveBeenCalledWith({
    name: 'Mon 10 km',
    distance: 10,
    race_date: '2027-03-01',
    available_days: [1, 2, 4, 7],
    target_time: null
  });
  await fireEvent.press(view.getByRole('button', { name: 'Modifier la course' }));
  expect(view.getByLabelText('Course cible').props.value).toBe(goal.name);
  await fireEvent.changeText(view.getByLabelText('Temps cible en minutes (facultatif)'), '60');
  await fireEvent.press(view.getByRole('button', { name: 'Enregistrer la course' }));
  await view.findByText('Plan indicatif.');
  expect(saveRaceGoal).toHaveBeenLastCalledWith(expect.objectContaining({ target_time: 3600 }));
  await fireEvent.press(view.getByRole('button', { name: 'Retirer la course' }));
  expect(deleteRaceGoal).not.toHaveBeenCalled();
  await fireEvent.press(view.getByRole('button', { name: 'Confirmer le retrait' }));
  await view.findByRole('button', { name: 'Définir une course' });
  expect(deleteRaceGoal).toHaveBeenCalledTimes(1);
});
it('retains the form on save error and permits retry', async () => {
  saveRaceGoal
    .mockRejectedValueOnce(new Error('Serveur indisponible'))
    .mockResolvedValueOnce({ goal });
  const view = await render(<RaceGoal />);
  await fill(view);
  await fireEvent.press(view.getByRole('button', { name: 'Enregistrer la course' }));
  await view.findByText('Serveur indisponible');
  expect(view.getByLabelText('Course cible').props.value).toBe(goal.name);
  await fireEvent.press(view.getByRole('button', { name: 'Enregistrer la course' }));
  await view.findByText('Plan indicatif.');
});
it('retries load errors and retains a goal on failed removal', async () => {
  getRaceGoal
    .mockRejectedValueOnce(new Error('Réseau indisponible'))
    .mockResolvedValueOnce({ goal });
  deleteRaceGoal.mockRejectedValueOnce(new Error('Retrait impossible'));
  const view = await render(<RaceGoal />);
  await view.findByText('Réseau indisponible');
  await fireEvent.press(view.getByRole('button', { name: 'Réessayer l’objectif de course' }));
  await fireEvent.press(await view.findByRole('button', { name: 'Retirer la course' }));
  await fireEvent.press(view.getByRole('button', { name: 'Confirmer le retrait' }));
  await view.findByText('Retrait impossible');
  expect(view.getByText('Plan indicatif.')).toBeTruthy();
});
it('validates required fields before calling the API', async () => {
  const view = await render(<RaceGoal />);
  await fireEvent.press(await view.findByRole('button', { name: 'Définir une course' }));
  await fireEvent.press(view.getByRole('button', { name: 'Enregistrer la course' }));
  await waitFor(() => expect(saveRaceGoal).not.toHaveBeenCalled());
  expect(view.getByText(/Renseigne une course/)).toBeTruthy();
});
