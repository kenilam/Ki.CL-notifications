import { useCallback, useMemo, useState } from 'react';

// API
import type { Notice } from 'notification/notification/documents';

type Pushed = Pick<Notice, 'id' | 'level' | 'message' | 'namespace' | 'title'>;

const useNoticesContext = () => {
  const [notices, setNotices] = useState<Pushed[]>([]);

  const push = useCallback((...added: Pushed[]) => {
    setNotices((current) => {
      const fresh = added.filter(({ id }) => {
        return !current.some((notice) => {
          return notice.id === id;
        });
      });

      return [
        ...fresh,
        ...current.map((notice) => {
          return (
            added.find(({ id }) => {
              return id === notice.id;
            }) ?? notice
          );
        }),
      ];
    });
  }, []);

  const clear = useCallback((...ids: string[]) => {
    setNotices((current) => {
      return current.filter(({ id }) => {
        return !ids.includes(id);
      });
    });
  }, []);

  return useMemo(() => {
    return { clear, notices, push };
  }, [clear, notices, push]);
};

export { useNoticesContext };
