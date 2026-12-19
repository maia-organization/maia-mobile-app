import {
  deleteAccount,
  deletePlannedWorkout,
  getPrivacySettings,
  getSocialNotifications,
  openSocialNotification,
  startSession,
  updateProfilePhoto,
  markConversationNotificationsRead,
  waitForMessageChanges
} from './userApi';

jest.mock('./authStorage', () => ({ getAuthToken: jest.fn().mockResolvedValue('token-test') }));

describe('userApi', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('consulte les notifications de la communauté avec le JWT et ouvre uniquement la notification choisie', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: {} })
    });
    await getSocialNotifications();
    expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/notifications\/social$/), {
      headers: { Authorization: 'Bearer token-test' }
    });
    await openSocialNotification('abc');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/notifications\/social\/abc\/read$/),
      { method: 'PUT', headers: { Authorization: 'Bearer token-test' } }
    );
  });

  it('attend les messages avec le JWT en en-tête puis acquitte uniquement les messages reçus', async () => {
    const { signal } = new AbortController();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { cursor: 'next' } })
    });
    await waitForMessageChanges('cursor', signal);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/messages\/changes\?cursor=cursor$/),
      { headers: { Authorization: 'Bearer token-test' }, signal }
    );
    await markConversationNotificationsRead('abc', ['received'], signal);
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/messages\/conversations\/abc\/notifications\/read$/),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ message_ids: ['received'] }),
        signal
      })
    );
  });

  it('transmet les choix de la séance au démarrage', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: { session_id: 'session-1' } })
    });
    await expect(startSession({ intensity: 'moderate', type: 'walk' })).resolves.toEqual({
      session_id: 'session-1'
    });
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/sessions\/start$/),
      expect.objectContaining({
        body: JSON.stringify({ intensity: 'moderate', type: 'walk' }),
        headers: { Authorization: 'Bearer token-test', 'Content-Type': 'application/json' },
        method: 'POST'
      })
    );
  });

  it('conserve le code métier des préférences manquantes', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        success: false,
        error: { code: 'PRIVACY_SETTINGS_NOT_FOUND', message: 'Préférences introuvables' }
      })
    });
    await expect(getPrivacySettings()).rejects.toMatchObject({
      code: 'PRIVACY_SETTINGS_NOT_FOUND',
      message: 'Préférences introuvables'
    });
  });

  it('accepte la suppression d’une séance planifiée sans corps JSON', async () => {
    const json = jest.fn().mockRejectedValue(new SyntaxError('Corps vide'));
    global.fetch = jest.fn().mockResolvedValueOnce({ ok: true, status: 204, json });
    await expect(deletePlannedWorkout('session-test')).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/planning\/session-test$/),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it.each([400, 404])('conserve les erreurs de suppression HTTP %s', async (status) => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: false,
      status,
      json: async () => ({ success: false, error: { message: 'Suppression refusée' } })
    });
    await expect(deletePlannedWorkout('session-test')).rejects.toThrow('Suppression refusée');
  });

  it.each(['abc123', null])(
    'transmet la modification de la photo au compte authentifié (%s)',
    async (photo) => {
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { user: { profilePhoto: photo } } })
      });
      await expect(updateProfilePhoto(photo)).resolves.toEqual({ user: { profilePhoto: photo } });
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/users\/me\/photo$/),
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ photo }),
          headers: { Authorization: 'Bearer token-test', 'Content-Type': 'application/json' }
        })
      );
    }
  );

  it('supprime le compte authentifié sans envoyer de corps JSON', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      json: jest.fn().mockResolvedValueOnce({
        data: { message: 'Compte supprimé.' },
        success: true
      }),
      ok: true
    });

    await expect(deleteAccount()).resolves.toEqual({ message: 'Compte supprimé.' });
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/users\/me$/),
      expect.objectContaining({
        headers: { Authorization: 'Bearer token-test' },
        method: 'DELETE'
      })
    );
  });
});
