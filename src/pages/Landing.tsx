import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, FileText, Zap, Layout as LayoutIcon } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      <header className="fixed top-0 w-full bg-white/80 backdrop-blur-md z-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xl font-bold text-indigo-600 font-display">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              P
            </div>
            ProdGen
          </div>
          <nav className="hidden md:flex gap-8">
            <a href="#features" className="text-sm font-medium text-slate-600 hover:text-slate-900">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-slate-600 hover:text-slate-900">How it Works</a>
            <a href="#pricing" className="text-sm font-medium text-slate-600 hover:text-slate-900">Pricing</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">Log in</Link>
            <Link to="/login" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="pt-32 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-5xl md:text-6xl font-bold tracking-tight text-slate-900 font-display mb-6"
          >
            AI-Powered <span className="text-indigo-600">Product Operations</span> System
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-xl text-slate-600 mb-10"
          >
            The command center for modern product teams. Ground your PRDs in reality, automate your planning, and track execution with AI-driven intelligence.
          </motion.p>
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex flex-col sm:flex-row justify-center gap-4"
          >
            <Link to="/login" className="px-8 py-4 text-base font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors flex items-center justify-center gap-2">
              Start Managing Smarter <ArrowRight className="w-5 h-5" />
            </Link>
            <a href="#demo" className="px-8 py-4 text-base font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center justify-center">
              View Demo
            </a>
          </motion.div>
        </div>

        <div className="mt-32 grid md:grid-cols-3 gap-12" id="features">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mb-6">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold font-display mb-3">Instant Analysis</h3>
            <p className="text-slate-600">Upload any document format. We extract the core problem, hypothesis, and metrics automatically.</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6">
              <LayoutIcon className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold font-display mb-3">Structured Output</h3>
            <p className="text-slate-600">Review and edit perfectly formatted sections before generating the final PRD.</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-violet-50 text-violet-600 rounded-2xl flex items-center justify-center mb-6">
              <Zap className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold font-display mb-3">Iterative Refinement</h3>
            <p className="text-slate-600">Not quite right? Ask the AI to regenerate specific sections with custom instructions.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
