/**
 * @file main.jsx
 * @description Entry point of the React frontend.
 *
 * Initialises the React application by creating a root within
 * the HTML document and rendering the main App component.
 * StrictMode is enabled to help identify potential problems
 * during development.
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
