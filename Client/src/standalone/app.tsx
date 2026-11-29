import React from 'react';

// API
import { Provider } from 'api/client';

// Routes
import { Route, Router } from 'design/router';

// Hooks
import { useResponsive } from 'design/hooks';

import { Header } from './header';
import { Page } from './page';
import { Session } from './session';

const Standalone: React.FunctionComponent = () => {
  useResponsive();

  return (
    <Session>
      <Provider>
        <Header />
        <Router>
          <Route path='/' element={<Page />} />
        </Router>
      </Provider>
    </Session>
  );
};

export { Standalone };
