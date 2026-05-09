import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await authApi.login({ email, password });
      if (res.data.success) {
        login(res.data.user, res.data.token);
        navigate('/');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-container-padding bg-[#0F2D4A] relative overflow-hidden">
      <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-400 opacity-10 rounded-full blur-[120px]"></div>
      <main className="w-full max-w-md z-10">
        <div className="bg-white rounded-xl overflow-hidden p-8 md:p-10 shadow-2xl">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-blue-50 mb-4 shadow-sm border border-blue-100">
              <span className="material-symbols-outlined text-blue-600 text-[32px]">lock</span>
            </div>
            <h1 className="text-2xl font-bold text-[#0F2D4A] mb-1">LeadHarvest Login</h1>
            <p className="text-sm text-slate-500 font-medium">Enter your credentials to access the panel</p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-lg text-sm font-bold bg-red-50 text-red-700 border border-red-200">
              {error}
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 ml-1">Email ID</label>
              <input
                className="block w-full px-4 py-3 bg-slate-50 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="admin@leadharvest.com"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 ml-1">Password</label>
              <input
                className="block w-full px-4 py-3 bg-slate-50 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                placeholder="••••••••"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              disabled={loading}
              className="w-full flex items-center justify-center py-4 bg-[#0F2D4A] text-white font-bold rounded-lg shadow-lg hover:bg-[#1a3d5f] transition-all disabled:opacity-50"
              type="submit"
            >
              {loading ? 'Authenticating...' : 'Sign In'} 
              {!loading && <span className="material-symbols-outlined ml-2">login</span>}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
