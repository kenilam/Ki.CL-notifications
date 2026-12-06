import React, { useState } from 'react';

// Components
import { Button } from 'design/components';

// Hooks
import { useTranslation } from 'design/hooks';

import { useNotificationContext } from 'notification/notification/context';

const Push: React.FunctionComponent = () => {
  const { t } = useTranslation('notification');
  const { push } = useNotificationContext();
  const [count, setCount] = useState(0);

  const onClick = () => {
    const next = count + 1;

    setCount(next);
    push({
      id: 'push',
      level: 'NEUTRAL',
      namespace: 'notification',
      title: { key: 'push_title', values: {} },
      message: { key: 'push', values: { count: next } },
    });
  };

  return (
    <Button onClick={onClick} variant='secondary'>
      {t('action_push')}
    </Button>
  );
};

export { Push };
