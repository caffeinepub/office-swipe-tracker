import { RouterProvider, createRouter, createRootRoute, createRoute, Outlet } from '@tanstack/react-router';
import { Toaster } from '@/components/ui/sonner';
import Layout from './components/Layout';
import DailyEntryPage from './pages/DailyEntryPage';
import WeeklyPage from './pages/WeeklyPage';
import MonthlyPage from './pages/MonthlyPage';

const rootRoute = createRootRoute({
  component: () => (
    <>
      <Layout>
        <Outlet />
      </Layout>
      <Toaster richColors position="top-right" />
    </>
  ),
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: DailyEntryPage,
});

const weeklyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/weekly',
  component: WeeklyPage,
});

const monthlyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/monthly',
  component: MonthlyPage,
});

const routeTree = rootRoute.addChildren([indexRoute, weeklyRoute, monthlyRoute]);

const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
