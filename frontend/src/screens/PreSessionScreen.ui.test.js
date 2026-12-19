import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { PreSessionScreen } from './PreSessionScreen';
import { startSession } from '../services/userApi';
jest.mock('../services/userApi', () => ({ startSession: jest.fn() }));
const route = { params: { workout: { duration: 35, intensity: 'high', type: 'run' } } };
beforeEach(() => {
  jest.clearAllMocks();
  startSession.mockResolvedValue({
    session_id: 's1',
    steps: [{ title: 'Effort', target_duration: 60 }]
  });
});
it('allows skipping without storing feedback', async () => {
  const navigation = { replace: jest.fn() };
  const view = await render(<PreSessionScreen navigation={navigation} route={route} />);
  await fireEvent.press(view.getByText('Passer et démarrer'));
  await waitFor(() =>
    expect(startSession).toHaveBeenCalledWith({ type: 'run', intensity: 'high' })
  );
  expect(navigation.replace).toHaveBeenCalledWith('Session', {
    sessionId: 's1',
    steps: [{ title: 'Effort', target_duration: 60 }],
    workout: route.params.workout
  });
});
it('offers a lighter workout only after the user chooses it', async () => {
  const navigation = { replace: jest.fn() };
  const view = await render(<PreSessionScreen navigation={navigation} route={route} />);
  await fireEvent.press(view.getByLabelText('Fatigue 5'));
  expect(startSession).not.toHaveBeenCalled();
  await fireEvent.press(view.getByText('Choisir la séance allégée'));
  await waitFor(() =>
    expect(startSession).toHaveBeenCalledWith({
      type: 'run',
      intensity: 'high',
      pre_feedback: { fatigue: 5 },
      accept_adaptation: true
    })
  );
  expect(navigation.replace).toHaveBeenCalledWith('Session', {
    sessionId: 's1',
    steps: [{ title: 'Effort', target_duration: 60 }],
    workout: { duration: 25, intensity: 'low', type: 'run' }
  });
});
it('retains the input after a network error and permits retry', async () => {
  startSession.mockRejectedValueOnce(new Error('Serveur indisponible'));
  const navigation = { replace: jest.fn() };
  const view = await render(<PreSessionScreen navigation={navigation} route={route} />);
  await fireEvent.press(view.getByLabelText('Énergie 1'));
  await fireEvent.press(view.getByText('Garder ma séance et démarrer'));
  expect(await view.findByText('Serveur indisponible')).toBeTruthy();
  expect(navigation.replace).not.toHaveBeenCalled();
  await fireEvent.press(view.getByText('Garder ma séance et démarrer'));
  await waitFor(() => expect(navigation.replace).toHaveBeenCalled());
});

it('locks the start action while the request is pending', async () => {
  let finish;
  startSession.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    })
  );
  const navigation = { replace: jest.fn() };
  const view = await render(<PreSessionScreen navigation={navigation} route={route} />);
  await fireEvent.press(view.getByText('Passer et démarrer'));
  await fireEvent.press(view.getByRole('button', { name: 'Passer et démarrer', disabled: true }));
  expect(startSession).toHaveBeenCalledTimes(1);
  finish({ session_id: 's1' });
  await waitFor(() => expect(navigation.replace).toHaveBeenCalledTimes(1));
});
