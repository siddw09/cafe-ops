"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { call } from "@/lib/http";
export function useFeed<T>(url: string, delay: number) {
  const [data, setData] = useState<T>(),
    [error, setError] = useState(""),
    [synced, setTime] = useState(0);
  const counter = useRef(0);
  const fetching = useRef(false);
  const refresh = useCallback(async () => {
    const n = ++counter.current;
    fetching.current = true;
    try {
      const next = await call<T>(url);
      if (n === counter.current) {
        setData(next);
        setError("");
        setTime(Date.now());
      }
    } catch (e) {
      if (n === counter.current) setError((e as Error).message);
    } finally {
      if (n === counter.current) fetching.current = false;
    }
  }, [url]);
  useEffect(() => {
    const offline = () => {
      counter.current++;
      fetching.current = false;
      setError("Offline. Waiting for a connection.");
    };
    const sync = () => {
      if (!navigator.onLine) offline();
      else if (!document.hidden) void refresh();
    };
    const timer = setInterval(() => {
      if (!fetching.current) sync();
    }, delay);
    const signals =
      url === "/api/staff/orders"
        ? new EventSource("/api/staff/signals")
        : null;
    if (signals) signals.onmessage = sync;
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    window.addEventListener("online", sync);
    window.addEventListener("offline", offline);
    const initial = setTimeout(sync, 0);
    return () => {
      signals?.close();
      clearTimeout(initial);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", offline);
    };
  }, [delay, refresh, url]);
  return { data, refresh, synced, error };
}
