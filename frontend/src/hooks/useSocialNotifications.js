import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { getSocialNotifications, openSocialNotification } from '../services/userApi';

export function useSocialNotifications(notificationId) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const request = useRef(0);

  const reload = useCallback(async () => {
    const current = ++request.current;
    try {
      const result = await (notificationId
        ? openSocialNotification(notificationId)
        : getSocialNotifications());
      if (current === request.current) {
        setData(result);
        setError('');
      }
    } catch (failure) {
      if (current === request.current) {
        setData(null);
        setError(failure.message);
      }
    }
  }, [notificationId]);

  useFocusEffect(
    useCallback(() => {
      void reload();
      const timer = notificationId ? null : setInterval(() => void reload(), 30000);
      return () => {
        request.current++;
        clearInterval(timer);
      };
    }, [notificationId, reload])
  );

  return { data, error, reload };
}
