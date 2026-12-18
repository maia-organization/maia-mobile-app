import { fireEvent, render } from '@testing-library/react-native';

import { processColor } from 'react-native';
import { colors } from '../theme';
import { BottomNavigation } from './MainTabsNavigator';

jest.mock('../services/weeklyGoalReminder', () => ({}));

const names = ['Home', 'Cycle', 'Community', 'Planning', 'Stats', 'Profile', 'Symptoms'];
const labels = ['Accueil', 'Cycle', 'Communauté', 'Planning', 'Objectifs', 'Profil'];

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

it('met en évidence uniquement la destination sélectionnée', async () => {
  const routes = names.map((name) => ({ key: name, name }));
  const descriptors = Object.fromEntries(routes.map(({ key }) => [key, { options: {} }]));
  const navigation = { emit: jest.fn(), navigate: jest.fn() };
  const bar = (index) => (
    <BottomNavigation descriptors={descriptors} navigation={navigation} state={{ index, routes }} />
  );
  const view = await render(bar(0));
  expect(view.getByTestId('planning-tab-icon').props.tintColor).toBe(processColor(colors.tabMuted));
  await view.rerender(bar(3));
  expect(view.getByTestId('planning-tab-icon').props.tintColor).toBe(
    processColor(colors.figmaYellow)
  );
  await view.rerender(bar(4));
  expect(view.getByTestId('planning-tab-icon').props.tintColor).toBe(processColor(colors.tabMuted));
  expect(
    view.getByRole('tab', { name: 'Aller à Objectifs' }).props.accessibilityState.selected
  ).toBe(true);
  await view.rerender(bar(6));
  expect(view.getByRole('tab', { name: 'Aller à Cycle' }).props.accessibilityState.selected).toBe(
    true
  );
  expect(
    view.getAllByRole('tab').filter((tab) => tab.props.accessibilityState.selected)
  ).toHaveLength(1);
});
