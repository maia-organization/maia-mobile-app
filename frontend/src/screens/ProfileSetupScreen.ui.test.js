import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { ProfileSetupScreen } from './ProfileSetupScreen';
import { getProfile, updateProfile } from '../services/userApi';

jest.mock('../services/userApi', () => ({ getProfile: jest.fn(), updateProfile: jest.fn() }));
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return { useFocusEffect: (callback) => React.useEffect(callback, [callback]) };
});

const profile = {
  birthdate: '1998-06-01',
  cycleStartDate: '2026-01-01',
  cycleLength: 28,
  goal: 'regularite',
  height: 165,
  level: 'debutante',
  weight: 60
};

describe('ProfileSetupScreen UI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getProfile.mockResolvedValue({ user: profile });
  });

  it('sauvegarde les informations personnelles et les choix de course', async () => {
    updateProfile.mockResolvedValueOnce({});
    const view = await render(<ProfileSetupScreen navigation={{ popTo: jest.fn() }} />);
    await view.findByText('Personnalise tes runs.');
    await fireEvent.press(view.getByRole('button', { name: 'Intermédiaire' }));
    await fireEvent.press(view.getByRole('button', { name: 'Sauvegarder mon profil' }));
    await waitFor(() =>
      expect(updateProfile).toHaveBeenCalledWith({
        birthdate: profile.birthdate,
        cycle_start_date: profile.cycleStartDate,
        cycle_length: 28,
        goal: 'regularite',
        height: 165,
        level: 'intermediaire',
        weight: 60
      })
    );
    expect(await view.findByText(/Profil sauvegardé/)).toBeTruthy();
  });

  it('affiche une erreur de sauvegarde sans effacer le profil', async () => {
    updateProfile.mockRejectedValueOnce(new Error('Serveur indisponible'));
    const view = await render(<ProfileSetupScreen navigation={{ popTo: jest.fn() }} />);
    await view.findByText('Personnalise tes runs.');
    await fireEvent.press(view.getByRole('button', { name: 'Sauvegarder mon profil' }));
    expect(await view.findByText('Serveur indisponible')).toBeTruthy();
    expect(view.getByDisplayValue('60')).toBeTruthy();
  });
});
