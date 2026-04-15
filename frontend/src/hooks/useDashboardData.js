import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../services";

const emptyItem = {
  sku: "",
  name: "",
  description: "",
  imageUrl: "",
  category: "",
  department: "HOUSEKEEPING",
  supplier: "",
  unit: "",
  quantityOnHand: 0,
  reorderLevel: 0,
  unitPrice: 0
};
const emptyTransaction = { itemId: "", type: "IN", quantity: 1, note: "", reference: "" };
const DASHBOARD_CACHE_KEY = "inventory_dashboard_cache";
const DASHBOARD_CACHE_TTL_MS = 60 * 1000;
const UNCATEGORIZED_LABEL = "Uncategorized";

function readDashboardCache() {
  const raw = sessionStorage.getItem(DASHBOARD_CACHE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.timestamp || Date.now() - parsed.timestamp > DASHBOARD_CACHE_TTL_MS) {
      sessionStorage.removeItem(DASHBOARD_CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(DASHBOARD_CACHE_KEY);
    return null;
  }
}

function writeDashboardCache(payload) {
  sessionStorage.setItem(DASHBOARD_CACHE_KEY, JSON.stringify({ ...payload, timestamp: Date.now() }));
}

export function useDashboardData(enabled, onNotify) {
  const [items, setItems] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState("");
  const [itemForm, setItemForm] = useState(emptyItem);
  const [txForm, setTxForm] = useState(emptyTransaction);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const loadingRef = useRef(false);

  const selectedItem = useMemo(
    () => items.find((item) => String(item.id) === String(selectedItemId)),
    [items, selectedItemId]
  );

  async function loadDashboard(options = {}) {
    const { silent = false } = options;
    if (loadingRef.current && !silent) {
      return;
    }
    loadingRef.current = true;
    if (!silent) {
      setLoading(true);
    }
    setError("");
    try {
      const [itemsData, lowStockData, summaryData] = await Promise.all([
        api.getItems(),
        api.getLowStock(),
        api.getStockSummary()
      ]);
      writeDashboardCache({
        items: itemsData,
        lowStock: lowStockData,
        summary: summaryData
      });
      setItems(itemsData);
      setLowStock(lowStockData);
      setSummary(summaryData);
      if (selectedItemId && !itemsData.some((item) => String(item.id) === String(selectedItemId))) {
        setSelectedItemId(itemsData[0]?.id ?? "");
      } else if (!selectedItemId && itemsData.length > 0) {
        setSelectedItemId(itemsData[0].id);
      }
    } catch (e) {
      setError(e.message);
      onNotify?.(e.message, "error");
    } finally {
      loadingRef.current = false;
      if (!silent) {
        setLoading(false);
      }
    }
  }

  async function loadTransactions(itemId) {
    if (!itemId) {
      setTransactions([]);
      return;
    }
    try {
      const tx = await api.getItemTransactions(itemId);
      setTransactions(tx);
    } catch (e) {
      setError(e.message);
      onNotify?.(e.message, "error");
    }
  }

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const cached = readDashboardCache();
    if (cached) {
      setItems(cached.items || []);
      setLowStock(cached.lowStock || []);
      setSummary(cached.summary || null);
      if (!selectedItemId && cached.items?.length > 0) {
        setSelectedItemId(cached.items[0].id);
      }
      loadDashboard({ silent: true });
      return;
    }
    loadDashboard();
  }, [enabled]);

  useEffect(() => {
    if (selectedItemId) {
      loadTransactions(selectedItemId);
      return;
    }
    setTransactions([]);
  }, [selectedItemId]);

  async function handleCreateItem(e) {
    e.preventDefault();
    try {
      await api.createItem({
        ...itemForm,
        imageUrl: (itemForm.imageUrl || "").trim(),
        department: itemForm.department,
        supplier: (itemForm.supplier || "").trim(),
        unit: (itemForm.unit || "").trim(),
        quantityOnHand: Number(itemForm.quantityOnHand),
        reorderLevel: Number(itemForm.reorderLevel),
        unitPrice: Number(itemForm.unitPrice)
      });
      setItemForm(emptyItem);
      await loadDashboard();
      onNotify?.("Item created successfully.", "success");
      return true;
    } catch (err) {
      setError(err.message);
      onNotify?.(err.message, "error");
      return false;
    }
  }

  async function handleDeleteItem(id) {
    try {
      await api.deleteItem(id);
      await loadDashboard();
      if (String(selectedItemId) === String(id)) {
        setSelectedItemId("");
        setTransactions([]);
      }
      onNotify?.("Item deleted successfully.", "success");
      return true;
    } catch (err) {
      setError(err.message);
      onNotify?.(err.message, "error");
      return false;
    }
  }

  async function handleUpdateItem(payload) {
    try {
      await api.updateItem(payload.id, {
        sku: (payload.sku || "").trim(),
        name: (payload.name || "").trim(),
        description: (payload.description || "").trim(),
        imageUrl: (payload.imageUrl || "").trim(),
        category: (payload.category || "").trim(),
        department: payload.department,
        supplier: (payload.supplier || "").trim(),
        unit: (payload.unit || "").trim(),
        quantityOnHand: Number(payload.quantityOnHand),
        reorderLevel: Number(payload.reorderLevel),
        unitPrice: Number(payload.unitPrice)
      });
      await loadDashboard();
      onNotify?.("Item updated successfully.", "success");
      return true;
    } catch (err) {
      setError(err.message);
      onNotify?.(err.message, "error");
      return false;
    }
  }

  async function handleCreateTransaction(e) {
    e.preventDefault();
    try {
      await api.createTransaction({
        ...txForm,
        itemId: Number(txForm.itemId),
        quantity: Number(txForm.quantity),
        reference: (txForm.reference || "").trim()
      });
      setTxForm(emptyTransaction);
      await loadDashboard();
      await loadTransactions(selectedItemId);
      onNotify?.("Transaction applied successfully.", "success");
      return true;
    } catch (err) {
      setError(err.message);
      onNotify?.(err.message, "error");
      return false;
    }
  }

  async function handleUploadImage(file) {
    try {
      const response = await api.uploadImage(file);
      return response.imageUrl;
    } catch (err) {
      setError(err.message);
      onNotify?.(err.message, "error");
      throw err;
    }
  }

  async function handleMergeCategory(sourceCategory, targetCategory) {
    const source = (sourceCategory || "").trim();
    const target = (targetCategory || "").trim();
    if (!source || !target || source === target) {
      onNotify?.("Choose two different category names.", "error");
      return false;
    }
    const normalizedSource = source.toLowerCase() === UNCATEGORIZED_LABEL.toLowerCase() ? "" : source;
    const normalizedTarget = target.toLowerCase() === UNCATEGORIZED_LABEL.toLowerCase() ? "" : target;
    const impactedItems = items.filter((item) => (item.category || "").trim() === normalizedSource);
    if (impactedItems.length === 0) {
      onNotify?.("No items found in the selected source category.", "error");
      return false;
    }

    try {
      await Promise.all(
        impactedItems.map((item) =>
          api.updateItem(item.id, {
            sku: item.sku,
            name: item.name,
            description: item.description || "",
            imageUrl: item.imageUrl || "",
            category: normalizedTarget,
            department: item.department || "HOUSEKEEPING",
            supplier: item.supplier || "",
            unit: item.unit || "",
            quantityOnHand: Number(item.quantityOnHand),
            reorderLevel: Number(item.reorderLevel),
            unitPrice: Number(item.unitPrice)
          })
        )
      );
      await loadDashboard();
      onNotify?.(`Moved ${impactedItems.length} item(s) from "${source}" to "${target}".`, "success");
      return true;
    } catch (err) {
      setError(err.message);
      onNotify?.(err.message, "error");
      return false;
    }
  }

  return {
    items,
    lowStock,
    summary,
    transactions,
    selectedItem,
    selectedItemId,
    setSelectedItemId,
    itemForm,
    setItemForm,
    txForm,
    setTxForm,
    error,
    loading,
    loadDashboard,
    handleCreateItem,
    handleUpdateItem,
    handleDeleteItem,
    handleCreateTransaction,
    handleUploadImage,
    handleMergeCategory
  };
}
