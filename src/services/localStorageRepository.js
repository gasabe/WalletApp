const KEYS = {
  transactions: "walletapp.transactions.v1",
  accounts: "walletapp.accounts.v1",
  categories: "walletapp.categories.v1",
  recurringItems: "walletapp.recurringItems.v1",
};

function read(collection) {
  try {
    return JSON.parse(localStorage.getItem(KEYS[collection]) || "[]");
  } catch {
    return [];
  }
}
function write(collection, value) {
  localStorage.setItem(KEYS[collection], JSON.stringify(value));
  return value;
}
function createCollectionRepository(collection) {
  return {
    getAll: async () => read(collection),
    create: async (item) => write(collection, [...read(collection), item]),
    update: async (id, changes) =>
      write(
        collection,
        read(collection).map((item) =>
          item.id === id ? { ...item, ...changes } : item,
        ),
      ),
    remove: async (id) =>
      write(
        collection,
        read(collection).filter((item) => item.id !== id),
      ),
  };
}

// Swap this adapter for an HTTP implementation without changing pages or hooks.
export const walletRepository = {
  transactions: createCollectionRepository("transactions"),
  accounts: createCollectionRepository("accounts"),
  categories: createCollectionRepository("categories"),
  recurringItems: createCollectionRepository("recurringItems"),
};
