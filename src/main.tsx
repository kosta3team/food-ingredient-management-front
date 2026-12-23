import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client' 
import './styles/common.css' // 공통 컴포넌트 스타일: 화면별 CSS보다 먼저 불러와야 화면에서 덮어쓸 수 있음
import FoodIngredientApp from './FoodIngredientApp.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode> 
    <FoodIngredientApp />
  </StrictMode>
)
