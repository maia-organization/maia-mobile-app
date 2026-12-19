import { AppState } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import { MessagingScreen } from './MessagingScreen';
import {
  createConversation,
  getConversationMessages,
  getConversations,
  getMessageMembers,
  markConversationNotificationsRead,
  sendConversationMessage,
  waitForMessageChanges
} from '../services/userApi';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect])
}));
jest.mock('../services/userApi', () => ({
  createConversation: jest.fn(),
  getConversationMessages: jest.fn(),
  getConversations: jest.fn(),
  getMessageMembers: jest.fn(),
  markConversationNotificationsRead: jest.fn(),
  sendConversationMessage: jest.fn(),
  waitForMessageChanges: jest.fn()
}));

describe('MessagingScreen UI', () => {
  const received = { id: 'm1', message: 'À demain !', sender_name: 'Lina', unread: true };
  const conversation = { id: 'conversation-1', recipient_name: 'Lina', unread_count: 1 };

  beforeEach(() => {
    jest.clearAllMocks();
    waitForMessageChanges.mockImplementation(() => new Promise(() => {}));
    getConversations.mockResolvedValue({ conversations: [] });
    getConversationMessages.mockResolvedValue({ messages: [] });
    markConversationNotificationsRead.mockResolvedValue({ read: true });
  });

  it('permet de choisir une runneuse puis d’envoyer un message', async () => {
    getMessageMembers.mockResolvedValue({ members: [{ id: 'member-1', name: 'Lina' }] });
    createConversation.mockResolvedValue({ conversation: { id: 'conversation-1' } });
    sendConversationMessage.mockResolvedValue({ message: { id: 'message-1' } });
    const view = await render(<MessagingScreen />);

    const newMessage = await view.findByRole('button', { name: 'Nouveau message' });
    await fireEvent.press(newMessage);
    expect(await view.findByText('Lina')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Lina' }));
    expect(await view.findByText('Lina')).toBeTruthy();

    await fireEvent.changeText(view.getByLabelText('Écrire un message'), 'Bravo pour ta sortie !');
    await fireEvent.press(view.getByRole('button', { name: 'Envoyer' }));
    expect(sendConversationMessage).toHaveBeenCalledWith(
      'conversation-1',
      'Bravo pour ta sortie !'
    );
  });

  it('affiche une erreur réseau lors de la récupération des conversations', async () => {
    getConversations.mockRejectedValueOnce(new Error("Impossible de joindre l'API Maïa."));
    const view = await render(<MessagingScreen />);

    await waitFor(() => expect(view.getByText("Impossible de joindre l'API Maïa.")).toBeTruthy());
  });

  it('affiche les nouveaux messages et les marque comme lus à l’ouverture', async () => {
    getConversations.mockResolvedValue({
      conversations: [{ id: 'conversation-1', recipient_name: 'Lina', unread_count: 2 }]
    });
    getConversationMessages.mockResolvedValueOnce({
      messages: [received, { ...received, id: 'm2' }]
    });
    const view = await render(<MessagingScreen />);

    expect(await view.findByText('2 nouveaux messages')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: /^Lina\b/ }));

    expect(markConversationNotificationsRead).toHaveBeenCalledWith(
      'conversation-1',
      ['m1', 'm2'],
      expect.anything()
    );
  });

  it('conserve les notifications non lues si le chargement des messages échoue', async () => {
    getConversations.mockResolvedValue({
      conversations: [{ id: 'conversation-1', recipient_name: 'Lina', unread_count: 1 }]
    });
    getConversationMessages.mockRejectedValueOnce(new Error('Impossible de charger les messages.'));
    const view = await render(<MessagingScreen />);

    await view.findByText('1 nouveau message');
    await fireEvent.press(view.getByRole('button', { name: /^Lina\b/ }));

    expect(await view.findByText('Impossible de charger les messages.')).toBeTruthy();
    expect(markConversationNotificationsRead).not.toHaveBeenCalled();
  });

  it('affiche une erreur si le marquage des notifications échoue', async () => {
    getConversations.mockResolvedValue({
      conversations: [{ id: 'conversation-1', recipient_name: 'Lina', unread_count: 1 }]
    });
    getConversationMessages.mockResolvedValueOnce({ messages: [received] });
    markConversationNotificationsRead.mockRejectedValueOnce(
      new Error('Les notifications ne peuvent pas être mises à jour.')
    );
    const view = await render(<MessagingScreen />);

    await view.findByText('1 nouveau message');
    await fireEvent.press(view.getByRole('button', { name: /^Lina\b/ }));

    expect(
      await view.findByText('Les notifications ne peuvent pas être mises à jour.')
    ).toBeTruthy();
  });

  it('actualise la liste puis le fil dès la réception, sans marquer les autres messages', async () => {
    getConversations
      .mockResolvedValueOnce({ conversations: [], cursor: 'a' })
      .mockResolvedValue({ conversations: [conversation], cursor: 'b' });
    getConversationMessages.mockResolvedValueOnce({ messages: [], cursor: 'b' }).mockResolvedValue({
      messages: [received, { ...received, id: 'old', unread: false, message: 'Salut' }],
      cursor: 'c'
    });
    waitForMessageChanges.mockResolvedValueOnce({ cursor: 'b' });
    const view = await render(<MessagingScreen />);
    expect(await view.findByText('1 nouveau message')).toBeTruthy();
    expect(markConversationNotificationsRead).not.toHaveBeenCalled();
    const listSignal = waitForMessageChanges.mock.calls[1][1];
    waitForMessageChanges.mockResolvedValueOnce({ cursor: 'c' });
    await fireEvent.press(view.getByRole('button', { name: /^Lina\b/ }));
    expect(listSignal.aborted).toBe(true);
    expect(await view.findByText('À demain !')).toBeTruthy();
    expect(markConversationNotificationsRead).toHaveBeenCalledWith(
      'conversation-1',
      ['m1'],
      expect.anything()
    );
    const activeSignal = waitForMessageChanges.mock.calls.at(-1)[1];
    await view.unmount();
    expect(activeSignal.aborted).toBe(true);
  });

  it('ignore l’historique tardif après un retour aux conversations', async () => {
    let finish;
    getConversations.mockResolvedValue({ conversations: [conversation] });
    getConversationMessages.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    const view = await render(<MessagingScreen />);
    await fireEvent.press(await view.findByRole('button', { name: /^Lina\b/ }));
    await fireEvent.press(view.getByRole('button', { name: 'Retour aux conversations' }));
    await act(async () => finish({ messages: [received], cursor: 'late' }));
    expect(markConversationNotificationsRead).not.toHaveBeenCalled();
    expect(waitForMessageChanges).not.toHaveBeenCalled();
  });

  it('suspend la réception en arrière-plan et recharge au retour', async () => {
    const listener = jest.spyOn(AppState, 'addEventListener');
    getConversations.mockResolvedValue({ conversations: [], cursor: 'a' });
    const view = await render(<MessagingScreen />);
    const onState = listener.mock.calls.at(-1)[1];
    listener.mockRestore();
    await act(async () => onState('background'));
    expect(waitForMessageChanges.mock.calls[0][1].aborted).toBe(true);
    getConversations.mockResolvedValueOnce({ conversations: [conversation], cursor: 'b' });
    await act(async () => onState('active'));
    expect(await view.findByText('1 nouveau message')).toBeTruthy();
  });
});
