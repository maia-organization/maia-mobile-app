import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { PreSessionScreen } from './PreSessionScreen';
import { startSession } from '../services/userApi';
jest.mock('../services/userApi', () => ({ startSession: jest.fn() }));
const route = { params: { workout: { duration: 35, intensity: 'high' } } };
beforeEach(() => {
  jest.clearAllMocks();
  startSession.mockResolvedValue({ session_id: 's1' });
});
it('allows skipping without storing feedback', async () => {
  const navigation = { replace: jest.fn() };
  const view = await render(<PreSessionScreen navigation={navigation} route={route} />);
  await fireEvent.press(view.getByText('Passer et démarrer'));
  await waitFor(() => expect(startSession).toHaveBeenCalledWith(undefined));
  expect(navigation.replace).toHaveBeenCalledWith('Session', {
    sessionId: 's1',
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
      pre_feedback: { fatigue: 5 },
      accept_adaptation: true
    })
  );
  expect(navigation.replace).toHaveBeenCalledWith('Session', {
    sessionId: 's1',
    workout: { duration: 25, intensity: 'low' }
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
