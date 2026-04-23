import React, { useState } from "react";
import { getText } from '../data/translations';
import { getFarmDataLocal } from '../services/storageService';

export default function Login({ setPage, lang = 'english', login, register, loginAsGuest }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const r = await login(email, pass);
      if (r.success) {
        // Check if farm data exists and is setup complete
        try {
          const farmData = getFarmDataLocal();
          if (farmData?.isSetupComplete) {
            setPage('dashboard');
          } else {
            setPage('init-area');
          }
        } catch (err) {
          console.warn('Error checking farm data:', err);
          setPage('init-area');
        }
      } else {
        setError(r.error || 'Login failed');
      }
    } catch (err) {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const r = await register(email, pass);
      if (r.success) {
        // Check if farm data exists and is setup complete
        try {
          const farmData = getFarmDataLocal();
          if (farmData?.isSetupComplete) {
            setPage('dashboard');
          } else {
            setPage('init-area');
          }
        } catch (err) {
          console.warn('Error checking farm data:', err);
          setPage('init-area');
        }
      } else {
        setError(r.error || 'Registration failed');
      }
    } catch (err) {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const continueGuest = async () => {
    setLoading(true);
    setError('');
    const r = await loginAsGuest();
    setLoading(false);
    if (r.success) {
      // Check if farm data exists and is setup complete
      try {
        const farmData = getFarmDataLocal();
        if (farmData?.isSetupComplete) {
          setPage('dashboard');
        } else {
          setPage('init-area');
        }
      } catch (err) {
        console.warn('Error checking farm data:', err);
        setPage('init-area');
      }
    } else {
      console.error('Guest login failed:', r.error);
      setError(r.error || 'Guest login failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-green-50 p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 w-full max-w-md">
        <h2 className="text-lg sm:text-xl font-bold mb-2">{getText(lang, 'login.title') || 'Login or Register'}</h2>
        <p className="text-xs sm:text-sm text-gray-500 mb-3">{getText(lang, 'login.localNote') || 'Data stored locally for demo'}</p>

        <input
          type="email"
          placeholder={getText(lang, 'login.emailPlaceholder') || 'Email'}
          className="border p-3 rounded w-full mb-2 sm:mb-3 min-h-[44px] text-base"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder={getText(lang, 'login.passwordPlaceholder') || 'Password'}
          className="border p-3 rounded w-full mb-2 sm:mb-3 min-h-[44px] text-base"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
        />
        {isRegistering && (
          <input
            type="password"
            placeholder={'Confirm password'}
            className="border p-3 rounded w-full mb-2 sm:mb-3 min-h-[44px] text-base"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
          />
        )}
        {error && (
          <div className="text-red-500 text-xs sm:text-sm mb-3">
            {typeof error === 'object' ? (error.message || 'An error occurred') : error}
          </div>
        )}

        <button className="w-full bg-green-600 text-white py-3 rounded mb-3 min-h-[44px] text-base font-medium" onClick={isRegistering ? handleRegister : handleLogin} disabled={loading}>
          {loading ? (isRegistering ? 'Registering...' : 'Logging in...') : (isRegistering ? 'Register' : 'Login')}
        </button>

        <button 
          onClick={continueGuest} 
          disabled={loading}
          className="w-full bg-gray-100 text-gray-800 py-3 rounded min-h-[44px] text-base font-medium hover:bg-gray-200 transition-colors focus-visible-ring"
          aria-label={getText(lang, 'login.continueGuest')}
        >
          {getText(lang, 'login.continueGuest') || 'Continue as Guest'}
        </button>

        <div className="mt-3 text-center text-sm">
          <button onClick={() => setIsRegistering(s => !s)} className="text-blue-600 underline min-h-[44px]">{isRegistering ? 'Have an account? Login' : 'New user? Register'}</button>
        </div>
      </div>
    </div>
  );
}
