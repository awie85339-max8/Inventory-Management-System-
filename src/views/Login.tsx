import React from 'react';
import { auth } from '../firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { motion } from 'motion/react';
import { Stethoscope, ShieldCheck, Zap } from 'lucide-react';

export default function Login() {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-emerald-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Accents */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-400 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-10 shadow-2xl relative z-10"
      >
        <div className="flex flex-col items-center text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <Stethoscope size={40} className="text-white" />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              AWAMED <span className="text-emerald-400">PHARMACY</span>
            </h1>
            <p className="text-emerald-100/70 font-medium">
              Inventory Management System
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 w-full py-6 border-y border-white/10">
            <div className="flex flex-col items-center space-y-2">
              <ShieldCheck className="text-emerald-400" size={20} />
              <span className="text-[10px] text-emerald-100/60 uppercase tracking-widest font-bold">Secure</span>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <Zap className="text-emerald-400" size={20} />
              <span className="text-[10px] text-emerald-100/60 uppercase tracking-widest font-bold">Fast</span>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <Package size={20} className="text-emerald-400" />
              <span className="text-[10px] text-emerald-100/60 uppercase tracking-widest font-bold">Accurate</span>
            </div>
          </div>

          <button
            onClick={handleLogin}
            className="w-full bg-white text-emerald-950 font-bold py-4 px-6 rounded-2xl flex items-center justify-center space-x-3 hover:bg-emerald-50 transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-xl"
          >
            <img 
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" 
              alt="Google" 
              className="w-6 h-6"
            />
            <span>Sign in with Google</span>
          </button>

          <p className="text-xs text-emerald-100/40">
            Authorized access only. By signing in, you agree to our terms of service and clinical guidelines.
          </p>
        </div>
      </motion.div>

      <div className="mt-12 text-emerald-100/30 text-sm font-medium">
        &copy; 2026 AWAMED PHARMACY. Designed for Pharm-D Excellence.
      </div>
    </div>
  );
}

function Package({ size, className }: { size: number, className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}
