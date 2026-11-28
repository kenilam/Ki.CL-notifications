import React, { Suspense } from 'react';

// Components
import { NotificationGroup } from 'design/components';

import { Item } from './item';
import { useNotifications } from './use-notifications';

const Contents: React.FunctionComponent = () => {
  const { clear, ended, shown } = useNotifications();

  if (!ended.length) {
    return null;
  }

  return (
    <NotificationGroup
      defaultOpen
      side='block-start'
      onOpenChange={(open) => {
        return open
          ? undefined
          : clear(
              ended.map(({ id }) => {
                return id;
              })
            );
      }}
    >
      {shown.map(({ id }) => {
        return (
          // Each sender's words load on their own, so one slow namespace holds up only its notification.
          <Suspense fallback={null} key={id}>
            <Item id={id} />
          </Suspense>
        );
      })}
    </NotificationGroup>
  );
};

export { Contents };
