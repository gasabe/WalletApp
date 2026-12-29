import { useCallback, useEffect, useState } from "react";
import { walletRepository } from "../services/localStorageRepository";

export function useWallet() {
  const [data, setData] = useState({
    transactions: [],
    accounts: [],
    categories: [],
    recurringItems: [],
  });
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const [transactions, accounts, categories, recurringItems] = await Promise.all(
        Object.values(walletRepository).map((repo) => repo.getAll()),
      );
      setData({ transactions, accounts, categories, recurringItems });
      setError("");
    } catch {
      setError(
        "No se pudieron cargar tus datos. Revisá el almacenamiento del navegador.",
      );
    }
  }, []);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [transactions, accounts, categories, recurringItems] = await Promise.all(
          Object.values(walletRepository).map((repo) => repo.getAll()),
        );
        if (active) {
          setData({ transactions, accounts, categories, recurringItems });
          setError("");
        }
      } catch {
        if (active) {
          setError(
            "No se pudieron cargar tus datos. RevisÃ¡ el almacenamiento del navegador.",
          );
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);
  const mutate = async (collection, action, ...args) => {
    try {
      await walletRepository[collection][action](...args);
      await refresh();
      return true;
    } catch {
      setError(
        "No se pudo guardar el cambio. Revisá el almacenamiento disponible.",
      );
      return false;
    }
  };
  return {
    ...data,
    error,
    refresh,
    add: (c, x) => mutate(c, "create", x),
    update: (c, key, x) => mutate(c, "update", key, x),
    remove: (c, key) => mutate(c, "remove", key),
  };
}
