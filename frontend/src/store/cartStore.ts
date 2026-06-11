import { create } from 'zustand';
import type { Cart, CartItem } from '../types';
import { cartApi } from '../utils/api';
import { calcCartTotal } from '../utils/format';

interface CartState {
  cart: Cart | null;
  isOpen: boolean;
  isLoading: boolean;
  fetchCart: () => Promise<void>;
  addItem: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  updateItem: (productId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  itemCount: () => number;
  total: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  cart: null,
  isOpen: false,
  isLoading: false,

  fetchCart: async () => {
    set({ isLoading: true });
    try {
      const res = await cartApi.get();
      set({ cart: res.data, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  addItem: async (productId, quantity) => {
    await cartApi.addItem(productId, quantity);
    await get().fetchCart();
  },

  removeItem: async (productId) => {
    await cartApi.removeItem(productId);
    await get().fetchCart();
  },

  updateItem: async (productId, quantity) => {
    if (quantity === 0) {
      await get().removeItem(productId);
    } else {
      await cartApi.addItem(productId, quantity);
      await get().fetchCart();
    }
  },

  clearCart: async () => {
    await cartApi.clear();
    set({ cart: null });
  },

  toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),

  itemCount: () => {
    const cart = get().cart;
    return cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  },

  total: () => {
    const cart = get().cart;
    if (!cart) return 0;
    return calcCartTotal(cart.items);
  },
}));
