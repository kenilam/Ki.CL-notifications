import React from 'react';

// Components
import { Button } from 'design/components';

// Hooks
import { useTranslation } from 'design/hooks';

import { useNotificationContext } from 'notification/notification/context';
import { PREVIEWS } from 'notification/page/constants';

const Push: React.FunctionComponent = () => {
  const { t } = useTranslation('notification');
  const { push } = useNotificationContext();
  const ended = PREVIEWS.filter(({ running }) => {
    return !running;
  });

  const onClick = () => {
    const { id, level } = ended[Math.floor(Math.random() * ended.length)];

    push({
      id: crypto.randomUUID(),
      level,
      namespace: 'notification',
      title: { key: 'push_title', values: {} },
      message: { key: 'preview', values: { context: id } },
    });
  };

  return (
    <Button onClick={onClick} variant='secondary'>
      {t('action_push')}
    </Button>
  );
};

export { Push };
