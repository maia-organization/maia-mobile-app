import { fireEvent, render } from '@testing-library/react-native';
import { ProfileScreen } from './ProfileScreen';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator } from 'expo-image-manipulator';
import { getProfile, updateProfilePhoto } from '../services/userApi';

jest.mock('../services/userApi', () => ({ getProfile: jest.fn(), updateProfilePhoto: jest.fn() }));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' }
}));

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return { useFocusEffect: (callback) => React.useEffect(callback, [callback]) };
});

beforeEach(() => jest.clearAllMocks());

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

const photo = 'data:image/jpeg;base64,abc123';

function mockPhotoSelection() {
  ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({
    canceled: false,
    assets: [{ uri: 'local.jpg', width: 800, height: 600 }]
  });
  ImageManipulator.manipulate.mockReturnValueOnce({
    crop: jest.fn(),
    resize: jest.fn(),
    release: jest.fn(),
    renderAsync: async () => ({ saveAsync: async () => ({ base64: 'abc123' }), release: jest.fn() })
  });
}

it('prévisualise, enregistre puis retire une photo avec les initiales de secours', async () => {
  getProfile.mockResolvedValueOnce({ user: { name: 'Camille Dupont' } });
  updateProfilePhoto
    .mockResolvedValueOnce({ user: { profilePhoto: photo } })
    .mockResolvedValueOnce({ user: { profilePhoto: null } });
  const view = await render(<ProfileScreen navigation={{ navigate: jest.fn() }} />);
  expect(await view.findByText('CD')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'Ajouter une photo' }));
  mockPhotoSelection();
  await fireEvent.press(view.getByRole('button', { name: 'Choisir une photo' }));
  expect(await view.findByLabelText('Photo de profil')).toBeTruthy();
  expect(updateProfilePhoto).not.toHaveBeenCalled();
  await fireEvent.press(view.getByRole('button', { name: 'Enregistrer la photo' }));
  expect(updateProfilePhoto).toHaveBeenLastCalledWith('abc123');
  await fireEvent.press(await view.findByRole('button', { name: 'Modifier ma photo' }));
  await fireEvent.press(view.getByRole('button', { name: 'Retirer la photo' }));
  await fireEvent.press(view.getByRole('button', { name: 'Enregistrer la photo' }));
  expect(updateProfilePhoto).toHaveBeenLastCalledWith(null);
  expect(await view.findByText('CD')).toBeTruthy();
});

it('conserve la photo après une erreur de transfert et permet de réessayer ou annuler', async () => {
  getProfile.mockResolvedValueOnce({ user: { name: 'Camille', profilePhoto: photo } });
  updateProfilePhoto.mockRejectedValueOnce(new Error('Serveur indisponible'));
  const view = await render(<ProfileScreen navigation={{ navigate: jest.fn() }} />);
  await fireEvent.press(await view.findByRole('button', { name: 'Modifier ma photo' }));
  ImagePicker.launchImageLibraryAsync.mockRejectedValueOnce(new Error('Permission refusée'));
  await fireEvent.press(view.getByRole('button', { name: 'Choisir une photo' }));
  expect(await view.findByText(/Impossible de sélectionner cette photo/)).toBeTruthy();
  mockPhotoSelection();
  await fireEvent.press(view.getByRole('button', { name: 'Choisir une photo' }));
  await fireEvent.press(view.getByRole('button', { name: 'Enregistrer la photo' }));
  expect(await view.findByText('Serveur indisponible')).toBeTruthy();
  await fireEvent.press(view.getByRole('button', { name: 'Annuler' }));
  expect(await view.findByRole('button', { name: 'Modifier ma photo' })).toBeTruthy();
  expect(view.getByLabelText('Photo de profil')).toBeTruthy();
});
