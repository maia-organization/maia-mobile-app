import { fireEvent, render } from '@testing-library/react-native';

import { requestPasswordReset } from '../services/authApi';
import { PasswordResetRequestScreen } from './PasswordResetRequestScreen';

jest.mock('../services/authApi', () => ({ requestPasswordReset: jest.fn() }));

describe('PasswordResetRequestScreen UI', () => {
  beforeEach(() => jest.clearAllMocks());

  it('envoie l’adresse normalisée puis confirme l’envoi', async () => {
    requestPasswordReset.mockResolvedValueOnce({});
    const view = await render(<PasswordResetRequestScreen navigation={{ navigate: jest.fn() }} />);

    await fireEvent.changeText(view.getByPlaceholderText('toi@email.com'), ' TEST@EMAIL.COM ');
    await fireEvent.press(view.getByRole('button', { name: 'Envoyer le lien' }));

    expect(await view.findByText(/Si un compte correspond/)).toBeTruthy();
    expect(requestPasswordReset).toHaveBeenCalledWith({ email: 'test@email.com' });
  });

  it('affiche l’erreur serveur', async () => {
    requestPasswordReset.mockRejectedValueOnce(new Error("L'e-mail ne peut pas être envoyé."));
    const view = await render(<PasswordResetRequestScreen navigation={{ navigate: jest.fn() }} />);

    await fireEvent.changeText(view.getByPlaceholderText('toi@email.com'), 'test@email.com');
    await fireEvent.press(view.getByRole('button', { name: 'Envoyer le lien' }));

    expect(await view.findByText("L'e-mail ne peut pas être envoyé.")).toBeTruthy();
  });
});
