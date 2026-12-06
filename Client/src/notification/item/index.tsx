import React from 'react';

// Components
import {
  Notification as Card,
  type NotificationProps,
} from 'design/components';

// Hooks
import { useTranslation } from 'design/hooks';

import { AVATARS, RUNNING } from 'notification/notification/avatars';
import type { Notice } from 'notification/notification/documents';

/** One notification, in the words of the service that sent it. */
const Item: React.FunctionComponent<
  Pick<NotificationProps, 'onClear' | 'to'> & {
    notice: Pick<Notice, 'level' | 'message' | 'namespace' | 'title'> &
      Partial<Pick<Notice, 'running'>>;
  }
> = ({
  notice: { level, message, namespace, running, title },
  onClear,
  to,
}) => {
  const { t } = useTranslation(namespace as 'notification');
  // The keys are the sender's, from a namespace this remote doesn't know the types of.
  const say = t as unknown as (
    key: string,
    values: Record<string, unknown>
  ) => string;

  return (
    <Card
      avatar={running ? RUNNING : AVATARS[level]}
      level={level.toLowerCase() as Lowercase<typeof level>}
      onClear={onClear}
      title={say(title.key, title.values)}
      to={to}
    >
      {say(message.key, message.values)}
    </Card>
  );
};

export { Item };
