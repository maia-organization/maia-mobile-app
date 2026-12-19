import { watchMessageChanges } from './messageChanges';
import { waitForMessageChanges } from './userApi';

jest.mock('./userApi', () => ({ waitForMessageChanges: jest.fn() }));

describe('watchMessageChanges', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.resetAllMocks();
  });
  afterEach(() => jest.useRealTimers());

  it('recharge après une coupure et annule le délai de reprise au démontage', async () => {
    const load = jest.fn().mockResolvedValue('cursor');
    waitForMessageChanges.mockRejectedValue(new Error('Réseau indisponible'));
    const stop = watchMessageChanges(load, jest.fn());
    await jest.advanceTimersByTimeAsync(7999);
    expect(load).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(load).toHaveBeenCalledTimes(2);
    stop();
    await jest.advanceTimersByTimeAsync(8000);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('relance la lecture dès le délai normal sans boucler sur une réponse prématurée', async () => {
    const load = jest.fn().mockResolvedValue('cursor');
    waitForMessageChanges
      .mockResolvedValue({ cursor: 'cursor' })
      .mockImplementationOnce(
        () => new Promise((resolve) => setTimeout(() => resolve({ cursor: 'cursor' }), 25000))
      );
    const stop = watchMessageChanges(load, jest.fn());
    await jest.advanceTimersByTimeAsync(25001);
    expect(load).toHaveBeenCalledTimes(2);
    stop();
  });
});
