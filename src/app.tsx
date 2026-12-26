import { useEffect, type ReactNode } from 'react';
import { createBrowserRouter, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { ConnectionGate } from '@/components/layout/connection-gate';
import { HapticClicks } from '@/components/layout/haptic-clicks';
import { Shell } from '@/components/layout/shell';
import { BrewDraftProvider } from '@/contexts/brew-draft-context';
import { CalculatorProvider } from '@/contexts/calculator-context';
import { DialogProvider } from '@/contexts/dialog-context';
import { SettingsProvider, useSettings } from '@/contexts/settings-context';
import { useLanguage } from '@/hooks/use-language';
import { useThemeMode } from '@/hooks/use-theme';
import { BeanPage } from '@/pages/bean';
import { BeansPage } from '@/pages/beans';
import { BrewPage } from '@/pages/brew';
import { ComparePage } from '@/pages/compare';
import { CrashPage } from '@/pages/crash';
import { GrinderPage } from '@/pages/grinder';
import { GrinderCatalogPage } from '@/pages/grinder-catalog';
import { GrinderEditPage } from '@/pages/grinder-edit';
import { GrindersPage } from '@/pages/grinders';
import { HomePage } from '@/pages/home';
import { JournalPage } from '@/pages/journal';
import { NotFoundPage } from '@/pages/not-found';
import { RecipePage } from '@/pages/recipe';
import { EditRecipePage, NewRecipePage } from '@/pages/recipe-edit';
import { RecipesPage } from '@/pages/recipes';
import { SessionPage } from '@/pages/session';
import { SettingsPage } from '@/pages/settings';
import { TimerPage } from '@/pages/timer';
import { applyTheme } from '@/styles/theme-vars';

const router = createBrowserRouter([
  {
    // Inside the router, because dialogs and pages both need its links.
    element: (
      <DialogProvider>
        <Outlet />
      </DialogProvider>
    ),
    errorElement: <CrashPage />,
    children: [
      { path: 'brewing/timer', element: <TimerPage /> },
      {
        element: <Shell />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'brew', element: <BrewPage /> },
          { path: 'recipes', element: <RecipesPage /> },
          { path: 'recipes/new', element: <NewRecipePage /> },
          { path: 'recipes/edit', element: <EditRecipePage /> },
          { path: 'recipes/:id', element: <RecipePage /> },
          { path: 'grinder', element: <GrindersPage /> },
          { path: 'grinders/new', element: <GrinderCatalogPage /> },
          { path: 'grinders/custom', element: <GrinderEditPage /> },
          { path: 'grinders/:id', element: <GrinderPage /> },
          { path: 'journal', element: <JournalPage /> },
          { path: 'journal/compare', element: <ComparePage /> },
          { path: 'journal/:id', element: <SessionPage /> },
          { path: 'beans', element: <BeansPage /> },
          { path: 'beans/new', element: <BeanPage /> },
          { path: 'beans/:id', element: <BeanPage /> },
          // The articles are a large part of the text and most visits skip them.
          { path: 'guide', lazy: async () => ({ Component: (await import('@/pages/guide')).GuidePage }) },
          { path: 'guide/:slug', lazy: async () => ({ Component: (await import('@/pages/guide')).ArticlePage }) },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

/** Waits for the saved preferences, so the first page has the right theme and language. */
function Preferences({ children }: { children: ReactNode }) {
  const { ready } = useSettings();
  const mode = useThemeMode();
  const lang = useLanguage();

  useEffect(() => {
    if (ready) applyTheme(mode);
  }, [mode, ready]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return ready ? children : null;
}

export function App() {
  return (
    <ConnectionGate>
      <SettingsProvider>
        <Preferences>
          <HapticClicks />
          <BrewDraftProvider>
            <CalculatorProvider>
              <RouterProvider router={router} />
            </CalculatorProvider>
          </BrewDraftProvider>
        </Preferences>
      </SettingsProvider>
    </ConnectionGate>
  );
}
