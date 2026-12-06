import React, {
  createContext,
  useContext,
  useMemo,
  type PropsWithChildren,
} from 'react';

// API
import type { Notice } from 'notification/notification/documents';

import { useNoticesContext } from './notices-context';

type Props = {
  /** Where a notice links: its sender's path, placed under wherever the consumer put that sender. Undefined shows it unlinked. */
  resolve: (notice: Pick<Notice, 'path' | 'source'>) => string | undefined;
};

type ContextValue = Props & ReturnType<typeof useNoticesContext>;

const Context = createContext<ContextValue | null>(null);

const NotificationProvider: React.FunctionComponent<
  PropsWithChildren<Props>
> = ({ children, resolve }) => {
  const notices = useNoticesContext();

  const value = useMemo(() => {
    return { ...notices, resolve };
  }, [notices, resolve]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
};

const useNotificationContext = () => {
  const context = useContext(Context);

  if (!context) {
    throw new Error(
      'useNotificationContext needs the NotificationProvider around it.'
    );
  }

  return context;
};

export { NotificationProvider, useNotificationContext };
