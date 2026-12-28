import { createBrowserRouter, type RouteObject } from 'react-router';
import { ErrorState, NotFoundState } from '@/components/states';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { SetPasswordPage } from '@/features/auth/SetPasswordPage';
import { AppLayout } from './AppLayout';
import { features } from './features';
import { RequireAccess, RequireSession, SignedOutOnly } from './guards';

export const routes: RouteObject[] = [
  {
    errorElement: <ErrorState error={null} onRetry={() => window.location.reload()} />,
    children: [
      {
        element: <SignedOutOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
      { path: '/set-password', element: <SetPasswordPage /> },
      {
        element: <RequireSession />,
        children: [
          {
            element: <AppLayout />,
            children: [
              ...features.flatMap((feature) =>
                feature.routes.map(({ path, element, permission, scope }) => ({
                  path,
                  element: (
                    <RequireAccess key={path} access={{ permission, scope }}>
                      {element}
                    </RequireAccess>
                  ),
                })),
              ),
              { path: '*', element: <NotFoundState /> },
            ],
          },
        ],
      },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
