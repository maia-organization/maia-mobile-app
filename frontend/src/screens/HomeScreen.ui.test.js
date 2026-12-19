import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { HomeScreen } from './HomeScreen';
import { adaptTodayWorkout, getTodayWorkout, startSession } from '../services/userApi';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect])
}));

jest.mock('../services/userApi', () => ({
  adaptTodayWorkout: jest.fn(),
  getTodayWorkout: jest.fn(),
  startSession: jest.fn()
}));

const workout = {
  duration: 35,
  encouragement: 'Ton énergie remonte : c’est un beau moment pour explorer à ton rythme.',
  intensity: 'progressive',
  phase: 'follicular',
  title: 'Course progressive',
  type: 'run'
};

describe('HomeScreen UI', () => {
  const navigation = { navigate: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    getTodayWorkout.mockResolvedValue(workout);
  });

  it('affiche l’encouragement adapté puis démarre la séance', async () => {
    const view = await render(<HomeScreen navigation={navigation} onLogout={jest.fn()} />);

    expect(await view.findByText(workout.encouragement)).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Lancer ma séance' }));

    expect(startSession).not.toHaveBeenCalled();
    expect(navigation.navigate).toHaveBeenCalledWith('PreSession', { workout });
  });

  it('affiche une erreur de chargement et permet de réessayer', async () => {
    getTodayWorkout
      .mockRejectedValueOnce(new Error("Impossible de joindre l'API Maïa."))
      .mockResolvedValueOnce(workout);
    const view = await render(<HomeScreen navigation={navigation} onLogout={jest.fn()} />);

    expect(await view.findByText("Impossible de joindre l'API Maïa.")).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Réessayer' }));

    await waitFor(() => expect(view.getByText(workout.encouragement)).toBeTruthy());
    expect(getTodayWorkout).toHaveBeenCalledTimes(2);
  });

  it('permet de passer à la marche et reflète la recommandation modifiée', async () => {
    adaptTodayWorkout.mockResolvedValue({
      ...workout,
      intensity: 'progressive',
      title: 'Marche adaptée',
      type: 'walk'
    });
    const view = await render(<HomeScreen navigation={navigation} onLogout={jest.fn()} />);

    await view.findByText(workout.encouragement);
    await fireEvent.press(view.getByRole('button', { name: 'Marche' }));

    expect(adaptTodayWorkout).toHaveBeenCalledWith({ intensity: 'progressive', type: 'walk' });
    expect(view.getByText('Marche adaptée')).toBeTruthy();
    expect(view.getByRole('button', { name: 'Marche', selected: true })).toBeTruthy();
  });

  it('conserve les accès aux symptômes et à la configuration du profil', async () => {
    const view = await render(<HomeScreen navigation={navigation} />);

    await view.findByText(workout.encouragement);
    await fireEvent.press(view.getByRole('button', { name: /Renseigner mes symptômes/ }));
    expect(navigation.navigate).toHaveBeenCalledWith('Symptoms');
    await fireEvent.press(view.getByRole('button', { name: 'Configurer mon profil' }));
    expect(navigation.navigate).toHaveBeenCalledWith('ProfileSetup');
  });

  it('propose une nouvelle séance après avoir terminé celle du jour', async () => {
    getTodayWorkout.mockResolvedValue({ ...workout, completed: true });
    const view = await render(<HomeScreen navigation={navigation} />);

    expect(await view.findByRole('button', { name: 'Lancer une nouvelle séance' })).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Marche' }));
    await fireEvent.press(view.getByRole('button', { name: 'Douce' }));
    expect(view.getByText('✓ Séance terminée')).toBeTruthy();
    expect(view.getByRole('button', { name: 'Marche', selected: true })).toBeTruthy();
    expect(view.getByRole('button', { name: 'Douce', selected: true })).toBeTruthy();
    expect(adaptTodayWorkout).not.toHaveBeenCalled();
    await fireEvent.press(view.getByRole('button', { name: 'Lancer une nouvelle séance' }));
    expect(startSession).not.toHaveBeenCalled();
    expect(navigation.navigate).toHaveBeenCalledWith('PreSession', {
      workout: { ...workout, completed: true, intensity: 'low', type: 'walk' }
    });
  });

  it('affiche l’erreur de l’adaptation impossible', async () => {
    adaptTodayWorkout.mockRejectedValue(new Error('La modification est indisponible.'));
    const view = await render(<HomeScreen navigation={navigation} onLogout={jest.fn()} />);

    await view.findByText(workout.encouragement);
    await fireEvent.press(view.getByRole('button', { name: 'Douce' }));

    expect(await view.findByText('La modification est indisponible.')).toBeTruthy();
    expect(view.getByRole('button', { name: 'Progressive', selected: true })).toBeTruthy();
  });
});
