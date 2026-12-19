import { fireEvent, render, waitFor } from '@testing-library/react-native';

import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator } from 'expo-image-manipulator';
import { CommunityScreen } from './CommunityScreen';
import {
  blockCommunityUser,
  commentCommunityPost,
  createCommunityPost,
  getCommunityComments,
  getCommunityFeed,
  getSessionHistory,
  likeCommunityPost,
  reportCommunityPost,
  removeCommunityPhoto,
  unlikeCommunityPost
} from '../services/userApi';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn()
}));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' }
}));

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect])
}));

jest.mock('../services/userApi', () => ({
  blockCommunityUser: jest.fn(),
  commentCommunityPost: jest.fn(),
  createCommunityPost: jest.fn(),
  getCommunityComments: jest.fn(),
  getSessionHistory: jest.fn(),
  getCommunityFeed: jest.fn(),
  likeCommunityPost: jest.fn(),
  reportCommunityPost: jest.fn(),
  removeCommunityPhoto: jest.fn(),
  unlikeCommunityPost: jest.fn()
}));

describe('CommunityScreen UI', () => {
  const post = {
    author_id: 'user-1',
    author_name: 'Lina',
    average_pace: 5.7,
    comments_count: 2,
    distance: 5.4,
    duration: 1860,
    id: 'post-1',
    likes_count: 4,
    message: 'Une sortie douce qui fait du bien.'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    getCommunityFeed.mockResolvedValue({ posts: [post] });
    getCommunityComments.mockResolvedValue({ comments: [] });
    getSessionHistory.mockResolvedValue({ sessions: [] });
  });

  it('affiche le fil d’actualité avec ses interactions', async () => {
    const view = await render(<CommunityScreen />);

    expect(await view.findByText('Une sortie douce qui fait du bien.')).toBeTruthy();
    expect(view.getByRole('button', { name: 'J’aime' })).toBeTruthy();
    expect(
      view.getByRole('button', { name: '2 commentaires, ouvrir la publication' })
    ).toBeTruthy();
    expect(view.getByText('5.40 km · 31 min · 5.7 min/km')).toBeTruthy();
  });

  it('affiche la photo autorisée et les initiales des autres autrices', async () => {
    const photo = 'data:image/jpeg;base64,abc123';
    getCommunityFeed.mockResolvedValueOnce({
      posts: [
        { ...post, author_photo: photo },
        { ...post, id: 'post-2', author_name: 'Eva Martin', author_photo: null }
      ]
    });
    const view = await render(<CommunityScreen />);
    expect(await view.findByLabelText('Photo de profil')).toBeTruthy();
    expect(view.getByText('EM')).toBeTruthy();
  });

  it('permet de choisir un motif puis confirme le signalement', async () => {
    reportCommunityPost.mockResolvedValue({ reported: true });
    const view = await render(<CommunityScreen />);

    await view.findByText(post.message);
    await fireEvent.press(view.getByRole('button', { name: 'Plus d’actions' }));
    await fireEvent.press(view.getByRole('button', { name: 'Signaler' }));
    await fireEvent.press(view.getByRole('button', { name: 'Motif : Harcèlement' }));
    await fireEvent.press(view.getByRole('button', { name: 'Envoyer le signalement' }));

    expect(reportCommunityPost).toHaveBeenCalledWith('post-1', 'Harcèlement');
    expect(
      await view.findByText('Signalement envoyé. Merci de contribuer à une communauté sûre.')
    ).toBeTruthy();
  });

  it('affiche une erreur lorsque le signalement échoue', async () => {
    reportCommunityPost.mockRejectedValueOnce(new Error('Le signalement est indisponible.'));
    const view = await render(<CommunityScreen />);

    await view.findByText(post.message);
    await fireEvent.press(view.getByRole('button', { name: 'Plus d’actions' }));
    await fireEvent.press(view.getByRole('button', { name: 'Signaler' }));
    await fireEvent.press(view.getByRole('button', { name: 'Motif : Autre' }));
    await fireEvent.press(view.getByRole('button', { name: 'Envoyer le signalement' }));

    expect(await view.findByText('Le signalement est indisponible.')).toBeTruthy();
  });

  it('masque immédiatement les publications de la runneuse bloquée', async () => {
    blockCommunityUser.mockResolvedValue({ blocked: true });
    const view = await render(<CommunityScreen />);

    await view.findByText(post.message);
    await fireEvent.press(view.getByRole('button', { name: 'Plus d’actions' }));
    await fireEvent.press(view.getByRole('button', { name: 'Bloquer' }));

    expect(blockCommunityUser).toHaveBeenCalledWith('user-1');
    await waitFor(() => expect(view.queryByText(post.message)).toBeNull());
  });

  it('ouvre le détail, affiche les commentaires et permet d’en ajouter un', async () => {
    getCommunityComments.mockResolvedValueOnce({
      comments: [{ id: 'comment-1', author_name: 'Eva', message: 'Bravo !' }]
    });
    const view = await render(<CommunityScreen />);
    await fireEvent.press(await view.findByRole('button', { name: 'Voir la publication de Lina' }));
    expect(await view.findByText('Bravo !')).toBeTruthy();
    await fireEvent.changeText(view.getByLabelText('Commenter Lina'), 'Merci !');
    await fireEvent.press(view.getByRole('button', { name: 'Envoyer' }));
    expect(commentCommunityPost).toHaveBeenCalledWith('post-1', 'Merci !');
  });

  it('permet d’ajouter puis de retirer son like', async () => {
    getCommunityFeed
      .mockResolvedValueOnce({ posts: [post] })
      .mockResolvedValueOnce({ posts: [{ ...post, liked_by_me: true, likes_count: 5 }] });
    const view = await render(<CommunityScreen />);
    await fireEvent.press(await view.findByRole('button', { name: 'J’aime' }));
    expect(likeCommunityPost).toHaveBeenCalledWith('post-1');
    await fireEvent.press(await view.findByRole('button', { name: 'Retirer mon j’aime' }));
    expect(unlikeCommunityPost).toHaveBeenCalledWith('post-1');
  });

  it('publie un texte sans séance depuis la communauté', async () => {
    createCommunityPost.mockResolvedValue({ post: { id: 'post-2' } });
    const view = await render(<CommunityScreen />);
    await fireEvent.press(view.getByRole('button', { name: 'Nouvelle publication' }));
    expect(view.getByRole('button', { name: 'Publier', disabled: true })).toBeTruthy();
    await fireEvent.changeText(view.getByLabelText('Message de la publication'), 'Bonjour !');
    await fireEvent.press(view.getByRole('radio', { name: 'Privée' }));
    await fireEvent.press(view.getByRole('button', { name: 'Publier' }));
    expect(createCommunityPost).toHaveBeenCalledWith({
      message: 'Bonjour !',
      session_id: null,
      visibility: 'private'
    });
  });

  it('conserve le texte si la publication échoue', async () => {
    createCommunityPost.mockRejectedValueOnce(new Error('Publication indisponible'));
    const view = await render(<CommunityScreen />);
    await fireEvent.press(view.getByRole('button', { name: 'Nouvelle publication' }));
    await fireEvent.changeText(view.getByLabelText('Message de la publication'), 'Bonjour !');
    await fireEvent.press(view.getByRole('button', { name: 'Publier' }));
    expect(await view.findByText('Publication indisponible')).toBeTruthy();
    expect(view.getByDisplayValue('Bonjour !')).toBeTruthy();
  });

  it('associe une séance terminée depuis l’historique', async () => {
    getSessionHistory.mockResolvedValueOnce({
      sessions: [
        {
          id: 'session-1',
          start_time: '2026-01-03T10:00:00Z',
          duration: 1800,
          distance: 5,
          status: 'completed'
        }
      ]
    });
    createCommunityPost.mockResolvedValue({ post: { id: 'post-2' } });
    const view = await render(<CommunityScreen />);
    await fireEvent.press(view.getByRole('button', { name: 'Nouvelle publication' }));
    await fireEvent.press(view.getByRole('button', { name: /Associer une séance/ }));
    await fireEvent.press(await view.findByRole('radio', { name: /03\/01\/2026/ }));
    await fireEvent.press(view.getByRole('button', { name: 'Publier' }));
    expect(createCommunityPost).toHaveBeenCalledWith({
      message: '',
      session_id: 'session-1',
      visibility: 'public'
    });
  });

  it('prévisualise plusieurs photos, retire une image et conserve le brouillon après un échec', async () => {
    ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'one.jpg', width: 800, height: 600 },
        { uri: 'two.jpg', width: 600, height: 800 }
      ]
    });
    for (const base64 of ['one', 'two']) {
      ImageManipulator.manipulate.mockReturnValueOnce({
        resize: jest.fn(),
        release: jest.fn(),
        renderAsync: async () => ({ saveAsync: async () => ({ base64 }), release: jest.fn() })
      });
    }
    createCommunityPost
      .mockRejectedValueOnce(new Error('Transfert indisponible'))
      .mockResolvedValueOnce({ post: { id: 'post-2' } });
    const view = await render(<CommunityScreen />);
    await fireEvent.press(view.getByRole('button', { name: 'Nouvelle publication' }));
    await fireEvent.changeText(view.getByLabelText('Message de la publication'), 'Bonjour !');
    await fireEvent.press(view.getByRole('button', { name: 'Ajouter des photos' }));
    expect(await view.findByLabelText('Aperçu photo 2')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Retirer la photo 1' }));
    expect(view.queryByLabelText('Aperçu photo 2')).toBeNull();
    await fireEvent.press(view.getByRole('button', { name: 'Publier' }));
    expect(await view.findByText('Transfert indisponible')).toBeTruthy();
    expect(view.getByLabelText('Aperçu photo 1')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Publier' }));
    expect(createCommunityPost).toHaveBeenLastCalledWith({
      message: 'Bonjour !',
      session_id: null,
      visibility: 'public',
      photos: ['two']
    });
  });

  it('affiche les photos dans le fil et le détail et permet à l’autrice de les retirer', async () => {
    const illustratedPost = {
      ...post,
      is_owner: true,
      photos: [{ id: 'photo-1', uri: 'data:image/jpeg;base64,abc123' }]
    };
    getCommunityFeed
      .mockResolvedValueOnce({ posts: [illustratedPost] })
      .mockResolvedValueOnce({ posts: [{ ...illustratedPost, photos: [] }] });
    removeCommunityPhoto.mockResolvedValueOnce({ removed: true });
    const view = await render(<CommunityScreen />);
    expect(await view.findByLabelText('Photo de la publication 1')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Voir la publication de Lina' }));
    expect(await view.findByLabelText('Photo de la publication 1')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Retirer la photo 1' }));
    expect(removeCommunityPhoto).toHaveBeenCalledWith('post-1', 'photo-1');
    await waitFor(() => expect(view.queryByLabelText('Photo de la publication 1')).toBeNull());
  });

  it('affiche une erreur réseau et recharge le fil', async () => {
    getCommunityFeed
      .mockRejectedValueOnce(new Error("Impossible de joindre l'API Maïa."))
      .mockResolvedValueOnce({ posts: [] });
    const view = await render(<CommunityScreen />);

    expect(await view.findByText("Impossible de joindre l'API Maïa.")).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => expect(view.getByText('Le fil prend son élan.')).toBeTruthy());
    expect(getCommunityFeed).toHaveBeenCalledTimes(2);
  });
});
