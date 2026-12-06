import React from 'react';

// API
import { Provider } from 'api/client';

// Routes
import { Route, Router } from 'design/router';

// Hooks
import { useResponsive } from 'design/hooks';

import { NotificationProvider } from 'notification/notification/context';

import { Header } from './header';
import { Page } from './page';
import { Session } from './session';

// On its own the page has no site for a notice to link into, so notices show unlinked.
const resolve = () => {
  return undefined;
};

const App: React.FunctionComponent = () => {
  useResponsive();

  return (
    <Session>
      <Provider>
        <NotificationProvider resolve={resolve}>
          <Header />
          <Router>
            <Route path='/' element={<Page />} />
          </Router>
        </NotificationProvider>
      </Provider>
    </Session>
  );
};

export { App };
