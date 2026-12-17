import { useCallback, useEffect, useState } from 'react'
import {
  readCart,
  removeCartLine,
  saveCart,
  updateCartLineQuantity,
} from '../lib/cart.js'
import { CartContext } from './cartContext.js'

// Keranjang pelanggan: dibaca dari localStorage saat mount, disimpan tiap berubah.
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readCart())

  useEffect(() => {
    saveCart(items)
  }, [items])

  const addItem = useCallback((line) => {
    setItems((current) => [...current, line])
  }, [])

  const updateQuantity = useCallback((index, delta) => {
    setItems((current) => updateCartLineQuantity(current, index, delta))
  }, [])

  const removeItem = useCallback((index) => {
    setItems((current) => removeCartLine(current, index))
  }, [])

  const clearCart = useCallback(() => {
    setItems([])
  }, [])

  return (
    <CartContext.Provider
      value={{ items, addItem, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  )
}
