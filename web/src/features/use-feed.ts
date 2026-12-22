"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { call } from "@/lib/http";
export function useFeed<T>(url: string, delay: number) {
  const [data, setData] = useState<T>(),
    [error, setError] = useState(""),
    [synced, setTime] = useState(0);
  const counter = useRef(0);
  const refresh = useCallback(async () => {
    const n = ++counter.current;
    try {
      const next = await call<T>(url);
      if (n === counter.current) {
        setData(next);
        setError("");
        setTime(Date.now());
      }
    } catch (e) {
      if (n === counter.current) setError((e as Error).message);
    }
  }, [url]);
  useEffect(() => {
    const offline = () => {
      counter.current++;
      setError("Offline. Waiting for a connection.");
    };
    const sync = () => {
      if (!navigator.onLine) offline();
      else if (!document.hidden) void refresh();
    };
    const timer = setInterval(sync, delay);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    window.addEventListener("online", sync);
    window.addEventListener("offline", offline);
    const initial = setTimeout(sync, 0);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", offline);
    };
  }, [delay, refresh]);
  return { data, refresh, synced, error };
}
