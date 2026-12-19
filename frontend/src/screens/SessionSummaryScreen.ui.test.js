import { fireEvent, render } from '@testing-library/react-native';

import { SessionSummaryScreen } from './SessionSummaryScreen';
import { completeSession, discardSession } from '../services/userApi';

jest.mock('../services/userApi', () => ({
  completeSession: jest.fn(),
  getSessionRoute: jest.fn().mockResolvedValue({ coordinates: [] }),
  discardSession: jest.fn()
}));

describe('SessionSummaryScreen UI', () => {
  const session = { average_pace: 360, distance: 5.4, duration: 1860 };
  const navigation = { replace: jest.fn(), popToTop: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('affiche un encouragement basé sur la performance', async () => {
    const view = await render(
      <SessionSummaryScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );

    expect(view.getByText(/belle distance/i)).toBeTruthy();
  });

  it('valide la séance puis ouvre son partage', async () => {
    completeSession.mockResolvedValueOnce({ session });
    const view = await render(
      <SessionSummaryScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );

    await fireEvent.press(view.getByRole('button', { name: 'Enregistrer ma séance' }));

    expect(completeSession).toHaveBeenCalledWith('session-1');
    expect(navigation.replace).toHaveBeenCalledWith('PublishRun', {
      session,
      sessionId: 'session-1'
    });
  });

  it('signale une erreur serveur lors de la validation', async () => {
    completeSession.mockRejectedValueOnce(new Error('La validation est indisponible.'));
    const view = await render(
      <SessionSummaryScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );

    await fireEvent.press(view.getByRole('button', { name: 'Enregistrer ma séance' }));
    expect(view.getByText('La validation est indisponible.')).toBeTruthy();
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it('demande confirmation, permet d’annuler et de réessayer un abandon en erreur', async () => {
    discardSession
      .mockRejectedValueOnce(new Error('Serveur indisponible'))
      .mockResolvedValueOnce({});
    const view = await render(
      <SessionSummaryScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );

    await fireEvent.press(view.getByRole('button', { name: 'Abandonner la séance' }));
    await fireEvent.press(view.getByRole('button', { name: 'Annuler' }));
    expect(discardSession).not.toHaveBeenCalled();
    await fireEvent.press(view.getByRole('button', { name: 'Abandonner la séance' }));
    await fireEvent.press(view.getByRole('button', { name: 'Confirmer l’abandon' }));
    expect(view.getByText('Serveur indisponible')).toBeTruthy();
    expect(navigation.popToTop).not.toHaveBeenCalled();
    await fireEvent.press(view.getByRole('button', { name: 'Confirmer l’abandon' }));
    expect(discardSession).toHaveBeenCalledWith('session-1');
    expect(navigation.popToTop).toHaveBeenCalledTimes(1);
  });
});

it('shows persisted step targets and partial results in the summary', async () => {
  const view = await render(
    <SessionSummaryScreen
      navigation={{ replace: jest.fn() }}
      route={{
        params: {
          sessionId: 'structured',
          session: {
            distance: 0.1,
            duration: 30,
            steps: [{ title: 'Échauffement', target_duration: 60 }],
            step_results: [{ duration: 30, distance: 0.1, completed: false }]
          }
        }
      }}
    />
  );
  expect(view.getByText('1. Échauffement')).toBeTruthy();
  expect(view.getByText(/Interrompue/)).toBeTruthy();
});
