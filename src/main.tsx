import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client' 
import FoodIngredientApp from './FoodIngredientApp.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode> 
    <FoodIngredientApp />
  </StrictMode>,
)
