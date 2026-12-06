import React from 'react';

import { useNotificationContext } from 'notification/notification/context';
import { Item } from 'notification/notification/item';

const Pushed: React.FunctionComponent<{ id: string }> = ({ id }) => {
  const { clear, notices } = useNotificationContext();
  const notice = notices.find((candidate) => {
    return candidate.id === id;
  });

  if (!notice) {
    return null;
  }

  return (
    <Item
      notice={notice}
      onClear={() => {
        clear(id);
      }}
    />
  );
};

export { Pushed };
