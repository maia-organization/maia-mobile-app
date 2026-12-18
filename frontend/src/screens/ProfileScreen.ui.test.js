import { fireEvent, render } from '@testing-library/react-native';
import { ProfileScreen } from './ProfileScreen';
import { getProfile } from '../services/userApi';

jest.mock('../services/userApi', () => ({ getProfile: jest.fn() }));
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return { useFocusEffect: (callback) => React.useEffect(callback, [callback]) };
});

it('affiche le profil même sans préférences et permet de les configurer', async () => {
  getProfile.mockResolvedValueOnce({ user: { name: 'Camille', email: 'test@example.invalid' } });
  const navigation = { navigate: jest.fn() };
  const view = await render(<ProfileScreen navigation={navigation} />);
  expect(await view.findByText('Mes informations')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'Paramètres' }));
  expect(navigation.navigate).toHaveBeenCalledWith('ProfileSettings');
  await fireEvent.press(view.getByRole('button', { name: 'Compléter mon profil' }));
  expect(navigation.navigate).toHaveBeenCalledWith('ProfileSetup', { source: 'Profile' });
});

it('permet de réessayer le chargement du profil', async () => {
  getProfile
    .mockRejectedValueOnce(new Error('Serveur indisponible'))
    .mockResolvedValueOnce({ user: { name: 'Camille' } });
  const view = await render(<ProfileScreen navigation={{ navigate: jest.fn() }} />);
  expect(await view.findByText('Serveur indisponible')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'Réessayer' }));
  expect(await view.findByText('Mes informations')).toBeTruthy();
});
