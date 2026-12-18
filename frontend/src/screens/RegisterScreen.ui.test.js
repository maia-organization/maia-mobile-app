import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { registerUser } from '../services/authApi';
import { RegisterScreen } from './RegisterScreen';

jest.mock('../services/authApi', () => ({ registerUser: jest.fn() }));

describe('RegisterScreen UI', () => {
  it('garde la validation du compte avant de passer au profil', async () => {
    const navigation = { navigate: jest.fn(), reset: jest.fn() };
    const view = await render(
      <RegisterScreen navigation={navigation} onAuthenticated={jest.fn()} />
    );

    await fireEvent.press(view.getByRole('button', { name: 'Continuer' }));

    expect(view.getByText('Vérifie les champs indiqués avant de continuer.')).toBeTruthy();
    expect(registerUser).not.toHaveBeenCalled();
    expect(navigation.reset).not.toHaveBeenCalled();
  });

  it('garde le retour vers la connexion', async () => {
    const navigation = { navigate: jest.fn(), reset: jest.fn() };
    const view = await render(
      <RegisterScreen navigation={navigation} onAuthenticated={jest.fn()} />
    );

    await fireEvent.press(view.getByRole('button', { name: 'Déjà un compte ? Connecte-toi' }));
    expect(navigation.navigate).toHaveBeenCalledWith('Login');
  });
  it('conserve les étapes et affiche une erreur de création sans naviguer', async () => {
    registerUser.mockRejectedValueOnce(new Error('Serveur indisponible'));
    const navigation = { navigate: jest.fn(), reset: jest.fn() };
    const view = await render(
      <RegisterScreen navigation={navigation} onAuthenticated={jest.fn()} />
    );

    await fireEvent.changeText(view.getByPlaceholderText('Ton prénom'), 'Camille');
    await fireEvent.changeText(view.getByPlaceholderText('toi@email.com'), 'test@example.invalid');
    await fireEvent.changeText(
      view.getByPlaceholderText('Crée un mot de passe solide'),
      'Test1234!'
    );
    await fireEvent.changeText(
      view.getByPlaceholderText('Saisis-le une seconde fois'),
      'Test1234!'
    );
    await fireEvent.press(view.getByRole('button', { name: 'Continuer' }));
    expect(view.getByText('Ton niveau')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Continuer' }));
    expect(view.getByText('Durée moyenne du cycle')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Créer le compte' }));
    await waitFor(() => expect(view.getByText('Serveur indisponible')).toBeTruthy());
    expect(registerUser).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'test@example.invalid', name: 'Camille' })
    );
    expect(navigation.reset).not.toHaveBeenCalled();
  });
});

it('revient à l’étape précédente en conservant les saisies', async () => {
  const navigation = { goBack: jest.fn(), navigate: jest.fn(), reset: jest.fn() };
  const view = await render(<RegisterScreen navigation={navigation} onAuthenticated={jest.fn()} />);
  await fireEvent.changeText(view.getByPlaceholderText('Ton prénom'), 'Camille');
  await fireEvent.changeText(view.getByPlaceholderText('toi@email.com'), 'test@example.invalid');
  await fireEvent.changeText(view.getByPlaceholderText('Crée un mot de passe solide'), 'Test1234!');
  await fireEvent.changeText(view.getByPlaceholderText('Saisis-le une seconde fois'), 'Test1234!');
  await fireEvent.press(view.getByRole('button', { name: 'Continuer' }));
  await fireEvent.press(view.getByRole('button', { name: 'Retour' }));
  expect(view.getByDisplayValue('Camille')).toBeTruthy();
  expect(navigation.goBack).not.toHaveBeenCalled();
});
