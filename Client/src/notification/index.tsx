import React, { Suspense } from 'react';

// Components
import { NotificationGroup } from 'design/components';

import { Pushed } from './pushed';
import { Stored } from './stored';
import { useNotifications } from './use-notifications';

/**
 * The bell. A consumer places it once, inside `NotificationProvider`, its
 * Apollo provider and its router. It opens once something has finished or a
 * page has pushed a notice, and closing it clears them all.
 */
const Notification: React.FunctionComponent = () => {
  const { close, ended, notices, shown } = useNotifications();

  if (!notices.length && !ended.length) {
    return null;
  }

  return (
    <NotificationGroup
      defaultOpen
      side='block-start'
      onOpenChange={(open) => {
        return open ? undefined : close();
      }}
    >
      {notices.map(({ id }) => {
        return (
          <Suspense fallback={null} key={id}>
            <Pushed id={id} />
          </Suspense>
        );
      })}
      {shown.map(({ id }) => {
        return (
          // Each sender's words load on their own, so one slow namespace holds up only its notification.
          <Suspense fallback={null} key={id}>
            <Stored id={id} />
          </Suspense>
        );
      })}
    </NotificationGroup>
  );
};

export { Notification };
