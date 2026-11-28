import React from 'react';

// Context
import { NotificationProvider } from './context';

// Partials
import { Contents } from './contents';

/**
 * The bell. A consumer places it once, inside its Apollo provider and
 * router. It opens once something has finished, and closing it dismisses
 * every finished notification. `resolve` turns a notice's path, relative to
 * its sender, into an address on the consumer's site.
 */
const Notification: React.FunctionComponent<
  React.ComponentProps<typeof NotificationProvider>
> = ({ resolve }) => {
  return (
    <NotificationProvider resolve={resolve}>
      <Contents />
    </NotificationProvider>
  );
};

export { Notification };
