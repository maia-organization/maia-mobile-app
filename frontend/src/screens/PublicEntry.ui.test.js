import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { OnboardingScreen } from './OnboardingScreen';
import { WelcomeScreen } from './WelcomeScreen';

const welcomeRoute = { index: 0, routes: [{ name: 'Welcome' }] };

describe('Entrée publique', () => {
  it('présente les quatre étapes et termine l’introduction', async () => {
    const navigation = { reset: jest.fn() };
    const onComplete = jest.fn().mockResolvedValue(undefined);
    const view = await render(<OnboardingScreen navigation={navigation} onComplete={onComplete} />);
    for (const title of [
      'Des séances pensées pour toi.',
      'Ton cycle, ton allié.',
      'Une communauté qui avance avec toi.'
    ]) {
      await fireEvent.press(view.getByRole('button', { name: 'Continuer' }));
      expect(view.getByText(title)).toBeTruthy();
    }
    await fireEvent.press(view.getByRole('button', { name: 'Découvrir Maïa' }));
    await waitFor(() => expect(navigation.reset).toHaveBeenCalledWith(welcomeRoute));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('permet de passer l’introduction même si la sauvegarde échoue', async () => {
    const navigation = { reset: jest.fn() };
    const onComplete = jest.fn().mockRejectedValue(new Error('Stockage indisponible'));
    const view = await render(<OnboardingScreen navigation={navigation} onComplete={onComplete} />);
    await fireEvent.press(view.getByRole('button', { name: 'Passer' }));
    await waitFor(() => expect(navigation.reset).toHaveBeenCalledWith(welcomeRoute));
  });

  it('ouvre les deux parcours de compte depuis l’accueil public', async () => {
    const navigation = { navigate: jest.fn() };
    const view = await render(<WelcomeScreen navigation={navigation} />);
    await fireEvent.press(view.getByRole('button', { name: 'Commencer' }));
    expect(navigation.navigate).toHaveBeenCalledWith('Register');
    await fireEvent.press(view.getByRole('button', { name: "J'ai déjà un compte" }));
    expect(navigation.navigate).toHaveBeenCalledWith('Login');
  });
});
