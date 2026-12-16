import { useCallback, useState } from 'react'
import { CartContext } from './cartContext.js'

// Keranjang sementara di memori; penyimpanan browser ditambahkan di Task 3.
export function CartProvider({ children }) {
  const [items, setItems] = useState([])

  const addItem = useCallback((line) => {
    setItems((current) => [...current, line])
  }, [])

  return (
    <CartContext.Provider value={{ items, addItem }}>
      {children}
    </CartContext.Provider>
  )
}
