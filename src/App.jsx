// App.jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './components/Home/Home';
import Navigation from './components/Navigation/Navigation';
import Contact from './components/Contact/Contact';
import SecretSanta from './components/SecretSanta/SecretSanta';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <Navigation />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cekilis" element={<SecretSanta />} />
          <Route path="/cekilis/:code" element={<SecretSanta />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;