// File: src/components/BentoGrid.tsx
import React, { useState, useEffect } from 'react';
import { Product } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

interface BentoGridProps {
  isDarkMode: boolean;
  onAddToCart: (p: Product, shade: string | null) => void;
  onWorkshopOpen: () => void;
  onVideoOpen: () => void;
  onChatbotOpen: () => void;
}

export default function BentoGrid({ 
  isDarkMode,
  onAddToCart, 
  onWorkshopOpen, 
  onVideoOpen, 
  onChatbotOpen 
}: BentoGridProps) {
  const [ugcIndex, setUgcIndex] = useState(0);
  
  const ugcImages = [
    "https://res.cloudinary.com/dafc66cma/image/upload/f_auto,q_auto,w_1200,c_limit/v1782255676/Waterproof_Makeup_Remover_UGC_i0nja3.png",
    "https://res.cloudinary.com/dafc66cma/image/upload/f_auto,q_auto,w_1200,c_limit/v1782255677/Waterproof_Makeup_Remover_UGC3_ddxmvw.png"
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setUgcIndex((prev) => (prev + 1) % ugcImages.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const bgPrimary = isDarkMode ? 'bg-[#1c1917]' : 'bg-[#f5f5f4]';
  const bgSecondary = isDarkMode ? 'bg-zinc-900' : 'bg-white';
  const textPrimary = isDarkMode ? 'text-white' : 'text-[#1c1917]';
  const textSecondary = isDarkMode ? 'text-[#e7e5e4]' : 'text-zinc-600';
  const border = isDarkMode ? 'border-white/5' : 'border-black/5';
  const hoverBorder = isDarkMode ? 'hover:border-white/20' : 'hover:border-black/20';

  return (
    <section id="bento-modules" aria-label="Features and Services" className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className={`md:col-span-8 ${bgPrimary} border ${border} p-12 flex flex-col justify-between relative ${hoverBorder} transition-all duration-700`}
        >
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400">Masterclasses</span>
          <div className="space-y-4 mt-6">
            <h3 className={`text-3xl font-serif font-light ${textPrimary}`}>1-on-1 Pretoria & Brits Makeup Workshops</h3>
            <p className={`text-sm ${textSecondary} max-w-md leading-relaxed tracking-wide`}>
              Master your personal makeup application with 1-on-1 guidance from founder Marcia Kgaphola. Customized instruction for your exact skin type.
            </p>
          </div>
          <button 
            onClick={onWorkshopOpen} 
            data-analytics-id="bento-workshop-cta"
            className={`mt-8 w-fit px-8 py-3 border ${isDarkMode ? 'border-[#d4af37] text-[#d4af37] hover:bg-[#d4af37] hover:text-black' : 'border-[#d4af37] text-[#0a0a0a] hover:bg-[#d4af37] hover:text-white'} text-[10px] font-black uppercase tracking-[0.2em] transition-colors duration-500`}
          >
            Book Pretoria & Brits Class
          </button>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className={`md:col-span-4 ${bgSecondary} border ${border} p-10 flex flex-col justify-between ${hoverBorder} transition-all duration-700`}
        >
          <div className="flex justify-between items-start">
            <span className={`text-[10px] font-mono px-3 py-1 ${isDarkMode ? 'bg-white/5 text-zinc-300' : 'bg-black/5 text-zinc-700'}`}>Top-Seller</span>
            <span className={`text-sm font-medium ${textPrimary}`}>R 350.00</span>
          </div>
          <div className="space-y-2 my-6">
            <h4 className={`font-serif text-xl font-light ${textPrimary}`}>3-in-1 HD Liquid Foundation</h4>
            <p className={`text-[11px] ${textSecondary} leading-relaxed tracking-wide`}>Primer, Concealer, and UV-mineral SPF shield.</p>
          </div>
          <button 
            onClick={() => onAddToCart({ id: 'foundation-3', name: 'HD Liquid Foundation - Shade 3', category: 'Face', price: 370, desc: '', swatches: [] }, null)}
            className={`w-full py-3 ${isDarkMode ? 'bg-white text-black hover:bg-zinc-200' : 'bg-black text-white hover:bg-zinc-800'} text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors duration-500`}
          >
            Quick Bag Add
          </button>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className={`md:col-span-5 ${bgPrimary} border ${border} p-10 flex flex-col justify-between ${hoverBorder} transition-all duration-700`}
        >
          <div className="space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400">Direct Commission</span>
            <h3 className={`text-xl font-serif font-light ${textPrimary}`}>Join the MUA Affiliate Team</h3>
            <p className={`text-[11px] ${textSecondary} leading-relaxed tracking-wide`}>
              Earn commissions, request bulk kit drops, and display certified local badges.
            </p>
          </div>
          <button onClick={() => alert("MUA Registration forms dispatched to email.")} className={`text-[11px] ${isDarkMode ? 'text-zinc-300' : 'text-zinc-700'} hover:opacity-70 uppercase text-left tracking-[0.2em] transition-opacity mt-6`}>
            Register MUA Profile →
          </button>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className={`md:col-span-7 ${bgSecondary} border ${border} p-10 flex flex-col justify-between ${hoverBorder} transition-all duration-700`}
        >
          <div className="space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400">Botanical Safety</span>
            <h3 className={`text-xl font-serif font-light ${textPrimary}`}>Interactive INCI Botanical Scanner</h3>
            <p className={`text-[11px] ${textSecondary} leading-relaxed max-w-md tracking-wide`}>
              Check ingredient safety scores, hazard rating meters, and sensitive skin ratings instantly. Powered by advanced AI.
            </p>
          </div>
          <div className="flex gap-4 mt-6">
            <button 
              onClick={onChatbotOpen} 
              data-analytics-id="bento-decode-cta"
              className={`px-6 py-3 ${isDarkMode ? 'bg-white text-black hover:bg-zinc-200' : 'bg-black text-white hover:bg-zinc-800'} text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors duration-500`}
            >
              Decode Ingredients
            </button>
            <button 
              onClick={onVideoOpen} 
              data-analytics-id="bento-video-cta"
              className={`px-6 py-3 border ${isDarkMode ? 'border-white/20 text-white hover:bg-white/5' : 'border-black/20 text-black hover:bg-black/5'} text-[10px] font-semibold uppercase tracking-[0.2em] transition-colors duration-500`}
            >
              Watch Textures
            </button>
          </div>
        </motion.div>

        {/* UGC Before/After Module */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className={`md:col-span-12 ${bgPrimary} border ${border} p-8 md:p-12 flex flex-col md:flex-row items-center gap-10 ${hoverBorder} transition-all duration-700`}
        >
          <div className="w-full md:w-1/2 relative aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl border border-[#d4af37]/30">
            <AnimatePresence mode="wait">
              <motion.img
                key={ugcIndex}
                src={ugcImages[ugcIndex]}
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
                className="absolute inset-0 w-full h-full object-cover"
                alt="Waterproof Makeup Remover Results"
              />
            </AnimatePresence>
            <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end z-10 pointer-events-none">
              <div className="bg-[#0a0a0a]/80 backdrop-blur-md text-[#d4af37] font-bold uppercase tracking-widest text-[10px] px-4 py-1.5 rounded-full border border-[#d4af37]/50 shadow-lg">
                {ugcIndex === 0 ? "Applying Remover" : "Happy & Glowing"}
              </div>
            </div>
          </div>

          <div className="w-full md:w-1/2 flex flex-col gap-5">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#d4af37] font-bold">Real Results</span>
            <h3 className={`text-2xl md:text-3xl font-serif font-light ${textPrimary} leading-tight`}>
              Effortless Waterproof <br/>Makeup Removal
            </h3>
            <div className="border-l-2 border-[#d4af37] pl-5 py-1 my-2">
              <p className={`text-sm ${textSecondary} leading-relaxed tracking-wide italic`}>
                "Organic, waterproof liquid oil makeup remover that gently cleanses and removes all types of makeup from the face, eyes, and lips while moisturizing the skin without leaving a greasy film."
              </p>
            </div>
            <button 
              onClick={() => {
                 document.getElementById('explore-products')?.scrollIntoView({ behavior: 'smooth' });
              }}
              data-analytics-id="bento-shop-cta"
              className="mt-2 w-fit text-[11px] font-bold uppercase tracking-[0.15em] border-b border-[#d4af37] text-[#d4af37] hover:text-white transition-colors pb-1"
            >
              Shop Makeup Remover
            </button>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
