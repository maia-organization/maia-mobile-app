import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { FeedbackScreen } from './FeedbackScreen';
import { saveSessionFeedback } from '../services/userApi';

jest.mock('../services/userApi', () => ({ saveSessionFeedback: jest.fn() }));

const route = { params: { sessionId: 'session-1' } };

describe('FeedbackScreen UI', () => {
  const navigation = { popToTop: jest.fn(), replace: jest.fn() };

  beforeEach(() => jest.clearAllMocks());

  it('enregistre les valeurs sélectionnées puis revient à l’accueil', async () => {
    saveSessionFeedback.mockResolvedValueOnce({});
    const view = await render(<FeedbackScreen navigation={navigation} route={route} />);
    await fireEvent.press(view.getByRole('button', { name: 'Énergie 4 sur 5' }));
    await fireEvent.press(view.getByRole('button', { name: 'Fatigue 2 sur 5' }));
    await fireEvent.press(view.getByRole('button', { name: 'Enregistrer mon ressenti' }));
    await waitFor(() =>
      expect(saveSessionFeedback).toHaveBeenCalledWith('session-1', { energy: 4, fatigue: 2 })
    );
    expect(navigation.popToTop).toHaveBeenCalledTimes(1);
  });

  it('garde le ressenti sélectionné en cas d’erreur serveur', async () => {
    saveSessionFeedback.mockRejectedValueOnce(new Error('Serveur indisponible'));
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const view = await render(<FeedbackScreen navigation={navigation} route={route} />);
    await fireEvent.press(view.getByRole('button', { name: 'Douleur 1 sur 5' }));
    await fireEvent.press(view.getByRole('button', { name: 'Enregistrer mon ressenti' }));
    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith(
        'Impossible d’enregistrer le ressenti',
        'Serveur indisponible'
      )
    );
    expect(view.getByRole('button', { name: 'Douleur 1 sur 5', selected: true })).toBeTruthy();
    expect(navigation.popToTop).not.toHaveBeenCalled();
    alert.mockRestore();
  });

  it('permet de passer le ressenti après une publication', async () => {
    const view = await render(
      <FeedbackScreen
        navigation={navigation}
        route={{ params: { sessionId: 'session-1', returnToCommunity: true } }}
      />
    );
    await fireEvent.press(view.getByRole('button', { name: 'Passer cette étape' }));
    expect(saveSessionFeedback).not.toHaveBeenCalled();
    expect(navigation.replace).toHaveBeenCalledWith('MainTabs', { screen: 'Community' });
  });
});
