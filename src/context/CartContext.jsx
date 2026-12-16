import { useCallback, useEffect, useState } from 'react'
import { readCart, saveCart } from '../lib/cart.js'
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

  return (
    <CartContext.Provider value={{ items, addItem }}>
      {children}
    </CartContext.Provider>
  )
}
