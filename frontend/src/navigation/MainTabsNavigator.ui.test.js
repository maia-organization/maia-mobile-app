import { fireEvent, render } from '@testing-library/react-native';

import { BottomNavigation } from './MainTabsNavigator';

jest.mock('../services/weeklyGoalReminder', () => ({}));

const names = ['Home', 'Cycle', 'Community', 'Planning', 'Stats', 'Profile', 'Symptoms'];
const labels = ['Accueil', 'Cycle', 'Communauté', 'Planning', 'Stats', 'Profil'];

it('conserve les six onglets accessibles et navigables', async () => {
  const routes = names.map((name) => ({ key: name, name }));
  const descriptors = Object.fromEntries(routes.map(({ key }) => [key, { options: {} }]));
  const navigation = {
    emit: jest.fn().mockReturnValue({ defaultPrevented: false }),
    navigate: jest.fn()
  };
  const view = await render(
    <BottomNavigation
      descriptors={descriptors}
      insets={{ bottom: 0 }}
      navigation={navigation}
      state={{ index: 0, routes }}
    />
  );

  for (const [index, label] of labels.entries()) {
    const tab = view.getByRole('tab', { name: `Aller à ${label}` });
    if (index) {
      await fireEvent.press(tab);
      expect(navigation.navigate).toHaveBeenLastCalledWith(names[index]);
    } else {
      expect(tab.props.accessibilityState.selected).toBe(true);
    }
  }
  expect(view.queryByRole('tab', { name: 'Aller à Symptoms' })).toBeNull();
});
