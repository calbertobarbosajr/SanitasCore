// SanitasCore.Web\src\App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Header } from './components/Header';
import { Home } from './pages/Home';
import { Booking } from './pages/Booking';
import { Admin } from './pages/Admin';
import { Register } from './pages/Register';
import { Plans } from './pages/Plans';
import { Login } from './pages/Login';

function App() {
  return (
    <BrowserRouter>
      <div className="font-sans bg-stone-50 text-slate-800 dark:bg-slate-900 dark:text-slate-100 min-h-screen flex flex-col">
        <Header />
        <main className="max-w-6xl mx-auto px-4 py-8 w-full flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/agendar/:id" element={<Booking />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/cadastro" element={<Register />} />
            <Route path="/planos" element={<Plans />} />
            <Route path="/login" element={<Login />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;