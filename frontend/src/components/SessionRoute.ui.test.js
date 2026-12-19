import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SessionRoute } from './SessionRoute';
import { getSessionRoute, deleteSessionRoute } from '../services/userApi';
jest.mock('../services/userApi', () => ({
  getSessionRoute: jest.fn(),
  deleteSessionRoute: jest.fn()
}));
const coordinates = [
  { lat: 48.85, lng: 2.35 },
  { lat: 48.86, lng: 2.36 }
];
beforeEach(() => {
  jest.clearAllMocks();
  getSessionRoute.mockResolvedValue({ coordinates });
});
it('shows a saved route and confirms before deleting it', async () => {
  deleteSessionRoute.mockResolvedValue(undefined);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const view = await render(<SessionRoute sessionId="s1" />);
  await fireEvent.press(await view.findByText('Supprimer mon trajet'));
  expect(deleteSessionRoute).not.toHaveBeenCalled();
  await act(async () => alert.mock.lastCall[2].find((item) => item.text === 'Supprimer').onPress());
  await waitFor(() => expect(deleteSessionRoute).toHaveBeenCalledWith('s1'));
  expect(await view.findByText(/GPS indisponible/)).toBeTruthy();
  alert.mockRestore();
});
it('preserves the route when deletion fails', async () => {
  deleteSessionRoute.mockRejectedValueOnce(new Error('Serveur indisponible'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const view = await render(<SessionRoute sessionId="s1" />);
  await fireEvent.press(await view.findByText('Supprimer mon trajet'));
  await act(async () => alert.mock.lastCall[2].find((item) => item.text === 'Supprimer').onPress());
  expect(await view.findByText('Serveur indisponible')).toBeTruthy();
  expect(view.getByLabelText('Carte du trajet GPS')).toBeTruthy();
  alert.mockRestore();
});
it('allows retrying a failed route request', async () => {
  getSessionRoute.mockRejectedValueOnce(new Error('Réseau indisponible'));
  const view = await render(<SessionRoute sessionId="s1" />);
  await fireEvent.press(await view.findByText('Réessayer'));
  expect(await view.findByLabelText('Carte du trajet GPS')).toBeTruthy();
});
