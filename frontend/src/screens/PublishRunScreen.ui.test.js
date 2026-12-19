import { fireEvent, render, waitFor } from '@testing-library/react-native';

import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator } from 'expo-image-manipulator';
import { PublishRunScreen } from './PublishRunScreen';
import { createCommunityPost } from '../services/userApi';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn()
}));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' }
}));
jest.mock('../services/userApi', () => ({ createCommunityPost: jest.fn() }));

describe('PublishRunScreen UI', () => {
  const navigation = { replace: jest.fn() };
  const session = { distance: 5.4, duration: 1860 };

  beforeEach(() => jest.clearAllMocks());

  it('publie une séance avec son ressenti et sa visibilité', async () => {
    createCommunityPost.mockResolvedValue({ post: { id: 'post-1' } });
    const view = await render(
      <PublishRunScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );

    await fireEvent.changeText(
      view.getByLabelText('Mon ressenti'),
      'Très belle énergie aujourd’hui.'
    );
    await fireEvent(view.getByLabelText('Inclure mon tracé GPS'), 'valueChange', true);
    await fireEvent.press(view.getByRole('button', { name: 'Publier ma course' }));

    await waitFor(() =>
      expect(createCommunityPost).toHaveBeenCalledWith({
        message: 'Très belle énergie aujourd’hui.',
        session_id: 'session-1',
        include_route: true,
        visibility: 'public'
      })
    );
    expect(navigation.replace).toHaveBeenCalledWith('Feedback', {
      sessionId: 'session-1',
      returnToCommunity: true
    });
  });

  it('joint une photo prise avec l’appareil à la séance', async () => {
    ImagePicker.requestCameraPermissionsAsync.mockResolvedValueOnce({ granted: true });
    ImagePicker.launchCameraAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'camera.jpg', width: 800, height: 600 }]
    });
    ImageManipulator.manipulate.mockReturnValueOnce({
      resize: jest.fn(),
      release: jest.fn(),
      renderAsync: async () => ({
        saveAsync: async () => ({ base64: 'photo' }),
        release: jest.fn()
      })
    });
    createCommunityPost.mockResolvedValueOnce({ post: { id: 'post-1' } });
    const view = await render(
      <PublishRunScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );
    await fireEvent.press(view.getByRole('button', { name: 'Prendre une photo' }));
    expect(await view.findByLabelText('Aperçu photo 1')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Publier ma course' }));
    expect(createCommunityPost).toHaveBeenCalledWith({
      message: '',
      session_id: 'session-1',
      include_route: false,
      visibility: 'public',
      photos: ['photo']
    });
  });

  it('affiche un refus de permission caméra et permet de poursuivre', async () => {
    ImagePicker.requestCameraPermissionsAsync.mockResolvedValueOnce({ granted: false });
    const view = await render(
      <PublishRunScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );
    await fireEvent.press(view.getByRole('button', { name: 'Prendre une photo' }));
    expect(
      await view.findByText('Autorise l’accès à l’appareil photo dans tes réglages.')
    ).toBeTruthy();
    expect(view.getByRole('button', { name: 'Publier ma course', disabled: false })).toBeTruthy();
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('affiche une erreur lorsque la publication échoue', async () => {
    createCommunityPost.mockRejectedValue(new Error('La publication est indisponible.'));
    const view = await render(
      <PublishRunScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );
    await fireEvent.press(view.getByRole('button', { name: 'Publier ma course' }));
    expect(await view.findByText('La publication est indisponible.')).toBeTruthy();
  });
});
