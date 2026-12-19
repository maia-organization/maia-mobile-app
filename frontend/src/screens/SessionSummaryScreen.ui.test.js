import { fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { SessionSummaryScreen } from './SessionSummaryScreen';
import { completeSession } from '../services/userApi';

jest.mock('../services/userApi', () => ({ completeSession: jest.fn() }));

describe('SessionSummaryScreen UI', () => {
  const session = { average_pace: 360, distance: 5.4, duration: 1860 };
  const navigation = { replace: jest.fn() };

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
    completeSession.mockResolvedValueOnce({});
    const view = await render(
      <SessionSummaryScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );

    await fireEvent.press(view.getByRole('button', { name: 'Valider ma séance' }));

    expect(completeSession).toHaveBeenCalledWith('session-1');
    expect(navigation.replace).toHaveBeenCalledWith('PublishRun', {
      session,
      sessionId: 'session-1'
    });
  });

  it('signale une erreur serveur lors de la validation', async () => {
    completeSession.mockRejectedValueOnce(new Error('La validation est indisponible.'));
    jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const view = await render(
      <SessionSummaryScreen
        navigation={navigation}
        route={{ params: { session, sessionId: 'session-1' } }}
      />
    );

    await fireEvent.press(view.getByRole('button', { name: 'Valider ma séance' }));

    expect(Alert.alert).toHaveBeenCalledWith(
      'Impossible de valider la séance',
      'La validation est indisponible.'
    );
    expect(navigation.replace).not.toHaveBeenCalled();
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
