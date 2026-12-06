import React from 'react';

// API
import { useMutation, useQuery } from '@apollo/client/react';

import { useNotificationContext } from 'notification/notification/context';
import {
  NotificationsDismissDocument,
  NotificationsDocument,
} from 'notification/notification/documents';
import { Item } from 'notification/notification/item';

const Stored: React.FunctionComponent<{ id: string }> = ({ id }) => {
  const { data } = useQuery(NotificationsDocument);
  const [dismiss] = useMutation(NotificationsDismissDocument, {
    refetchQueries: [NotificationsDocument],
  });
  const { resolve } = useNotificationContext();
  const notification = data?.notifications.find((candidate) => {
    return candidate.id === id;
  });

  if (!notification) {
    return null;
  }

  return (
    <Item
      notice={notification}
      onClear={
        notification.running
          ? undefined
          : () => {
              return void dismiss({ variables: { ids: [id] } });
            }
      }
      to={resolve(notification)}
    />
  );
};

export { Stored };
