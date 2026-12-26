import { useEffect, useState } from "react";

/**
 * Delays updating the returned value until `delay` ms have elapsed
 * since the last change. Used across all search inputs, directory filters,
 * and header lookups to avoid redundant API requests.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
