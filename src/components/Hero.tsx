// File: src/components/Hero.tsx
import React, { useState, useEffect } from 'react';
import { ArrowRight, ArrowUpRight, Award, Check, Crown, Gift, MessageCircle, Sparkles, Truck } from 'lucide-react';
import { motion } from 'framer-motion';
import { CHRISTMAS_DELIVERY_FEE, CHRISTMAS_HERO, cld, rand, whatsappLink } from '../data/christmas';

interface HeroProps {
  isDarkMode?: boolean;
  onVTOOpen?: () => void;
  /**
   * "christmas" renders the December campaign hero instead of the evergreen
   * slider. The art is full-bleed edge to edge through a real <picture>:
   * phones fetch the 9:16 vertical image, tablets and desktop fetch the 16:9
   * banner. Copy sits below the art on small screens and in its dark left
   * negative space on laptop and larger screens.
   */
  variant?: 'default' | 'christmas';
  onShopCombos?: () => void;
}


const heroImages = [
  "https://res.cloudinary.com/dafc66cma/image/upload/v1783187645/Hero_Image_of_Profuse_Beauty1_xmuquq.jpg",
  "https://res.cloudinary.com/dafc66cma/image/upload/v1783187644/Hero_Image_of_Profuse_Beauty2_l7fewk.jpg",
  "https://res.cloudinary.com/dafc66cma/image/upload/v1783187639/Hero_Image_of_Profuse_Beauty3_hmmiyr.jpg",
  "https://res.cloudinary.com/dafc66cma/image/upload/v1783187656/Hero_Image_of_Profuse_Beauty5_vukfzj.jpg",
  "https://res.cloudinary.com/dafc66cma/image/upload/v1783187667/Hero_Image_of_Profuse_Beauty6_daqmv6.jpg",
  "https://res.cloudinary.com/dafc66cma/image/upload/v1783187668/Hero_Image_of_Profuse_Beauty7_nj6lcw.jpg",
  "https://res.cloudinary.com/dafc66cma/image/upload/v1783187643/Hero_Image_of_Profuse_Beauty_8_co5obd.jpg",
  "https://res.cloudinary.com/dafc66cma/image/upload/v1783187647/Hero_Image_of_Profuse_Beauty_jdmllk.jpg"
];

// Helper to inject Cloudinary optimization and scaling params
const getOptimizedUrl = (url: string, width?: number) => {
  const replacement = width ? `q_auto,f_auto,w_${width}` : 'q_auto,f_auto';
  return url.replace('/upload/', `/upload/${replacement}/`);
};

export default function Hero({ onVTOOpen, variant = 'default', onShopCombos }: HeroProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const isChristmas = variant === 'christmas';

  useEffect(() => {
    if (isChristmas) return;
    // Crossfade every 3.5 seconds to allow Ken Burns effect to display nicely
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % heroImages.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [isChristmas]);

  if (isChristmas) {
    return (
      <section
        id="hero"
        aria-label="Profuse Beauty Christmas gift edit"
        className="relative isolate w-full overflow-hidden bg-[#08080A] lg:min-h-[700px] xl:min-h-[760px]"
      >
        {/* Full-bleed art direction: phones get the vertical 9:16 hero, tablets
            and desktop get the wide 16:9 banner. The image spans edge to edge;
            on laptop and larger screens the copy sits in its dark left space. */}
        <div className="relative aspect-[9/16] max-h-[720px] min-h-[480px] w-full sm:aspect-[4/3] sm:max-h-[560px] md:aspect-[16/9] md:max-h-none md:min-h-0 lg:absolute lg:inset-0 lg:aspect-auto lg:h-full lg:max-h-none">
          <picture className="block h-full w-full">
            <source
              media="(min-width: 768px)"
              srcSet={`${cld(CHRISTMAS_HERO.desktop, 'q_auto,f_auto,w_768')} 768w, ${cld(
                CHRISTMAS_HERO.desktop,
                'q_auto,f_auto,w_1280',
              )} 1280w, ${cld(CHRISTMAS_HERO.desktop, 'q_auto,f_auto,w_1920')} 1920w`}
              sizes="100vw"
            />
            <img
              src={cld(CHRISTMAS_HERO.mobile, 'q_auto,f_auto,w_720')}
              srcSet={`${cld(CHRISTMAS_HERO.mobile, 'q_auto,f_auto,w_480')} 480w, ${cld(
                CHRISTMAS_HERO.mobile,
                'q_auto,f_auto,w_720',
              )} 720w`}
              sizes="100vw"
              alt="Profuse Beauty Christmas gift edit: HD Liquid Foundation, eyeshadow palette, highlighter and brush on a black and gold stage"
              width={720}
              height={1280}
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-[center_45%] sm:object-[center_55%] md:object-center lg:object-[72%_58%]"
            />
          </picture>
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#08080A] to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 hidden bg-gradient-to-r from-[#08080A]/85 via-[#08080A]/40 to-transparent lg:block"
          />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-12 pt-8 sm:px-8 md:pt-10 lg:absolute lg:inset-0 lg:flex lg:items-center lg:px-12 lg:pb-0 lg:pt-0">
          <div className="mx-auto w-full max-w-xl text-center lg:mx-0 lg:text-left lg:max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/[0.07] px-4 py-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
              <span className="font-inter text-[10px] uppercase tracking-[0.26em] text-[#F3E5AB]">
                The Christmas Edit · Limited
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
              className="mt-5 font-serif text-[clamp(2.6rem,7.4vw,4.9rem)] font-semibold leading-[0.94] tracking-tight text-[#F3E5AB]"
            >
              Merry,
              <br className="hidden sm:block" /> Flawless{' '}
              <span className="italic text-[#D4AF37]">&amp;</span>
              <br className="hidden sm:block" /> Golden.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.22, ease: 'easeOut' }}
              className="mx-auto mt-5 max-w-md font-inter text-sm leading-relaxed text-[#F3E5AB]/70 sm:text-base lg:mx-0"
            >
              Three limited-edition Christmas combos, wrapped in black &amp; gold. HD coverage,
              waterproof removal and festive colour, delivered nationwide across South Africa.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.34, ease: 'easeOut' }}
              className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
            >
              <button
                type="button"
                onClick={onShopCombos}
                data-analytics-id="xmas-hero-cta"
                className="group inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37] px-7 py-3.5 text-[11px] font-black uppercase tracking-[0.18em] text-[#08080A] shadow-[0_14px_40px_-14px_rgba(212,175,55,0.8)] transition-transform hover:-translate-y-0.5 active:translate-y-0 sm:w-auto"
              >
                Shop Christmas Combos
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <a
                href={whatsappLink(
                  "Hi Profuse Beauty! I'm shopping the Christmas combos and I'd love a shade match. Could you advise me?",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#08080A]/40 px-6 py-3.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#F3E5AB] backdrop-blur-sm transition-colors hover:border-[#D4AF37] hover:bg-[#D4AF37]/10 sm:w-auto"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                Ask a shade advisor
              </a>
            </motion.div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10px] uppercase tracking-[0.16em] text-[#F3E5AB]/55 lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#D4AF37]" /> Nationwide delivery {rand(CHRISTMAS_DELIVERY_FEE)}
              </span>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <Gift className="h-3.5 w-3.5 text-[#D4AF37]" /> Gift-ready packaging
              </span>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <Check className="h-3.5 w-3.5 text-[#D4AF37]" /> Secure Payfast checkout
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="hero" aria-label="Welcome to Profuse Beauty" className="relative w-full h-[100vh] min-h-[600px] overflow-hidden bg-black">
      
      {/* Background Image Slider with Seamless crossfade and Ken Burns effect */}
      <div className="absolute inset-0 overflow-hidden bg-black z-0">
        {heroImages.map((src, idx) => (
          <motion.img
            key={idx}
            src={getOptimizedUrl(src)}
            srcSet={`
              ${getOptimizedUrl(src, 800)} 800w,
              ${getOptimizedUrl(src, 1600)} 1600w,
              ${getOptimizedUrl(src, 2400)} 2400w
            `}
            sizes="100vw"
            alt="Profuse Beauty Hero Background"
            fetchPriority={idx === 0 ? "high" : "auto"}
            decoding="async"
            initial={{ opacity: 0, scale: 1 }}
            animate={{ 
              opacity: currentImageIndex === idx ? 1 : 0,
              scale: currentImageIndex === idx ? 1.06 : 1
            }}
            transition={{ 
              opacity: { duration: 1.5, ease: "easeInOut" },
              scale: { duration: 5.5, ease: "easeOut" } 
            }}
            className="absolute inset-0 w-full h-full object-cover object-[center_20%] sm:object-center"
          />
        ))}
        {/* Dark gradient overlay to ensure text readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/80" />
      </div>

      {/* Hero Content Overlays */}
      <div className="absolute inset-0 z-10 flex flex-col justify-center px-6 sm:px-10 lg:px-16 pointer-events-none">
        <div className="max-w-4xl pointer-events-auto">
          
          {/* Tagline */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="mb-6 lg:mb-8 flex items-center gap-3"
          >
            <Crown className="w-4 h-4 text-amber-400/80" />
            <span className="text-amber-400/80 text-xs sm:text-sm font-inter tracking-[0.3em] uppercase">
              Premium Luxury Beauty & Cosmetic Wellness
            </span>
          </motion.div>

          {/* Main Heading */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            className="flex flex-col"
          >
            <h1 className="font-podium text-[#D4AF37] font-bold uppercase leading-[0.92] tracking-tight text-[clamp(2.5rem,6vw,5.5rem)] drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]">
              Cultivate.<br/>
              Natural.<br/>
              Beauty.
            </h1>
          </motion.div>

          {/* Subtext */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
            className="mt-6 lg:mt-8"
          >
            <p className="text-white/80 text-sm sm:text-base font-inter leading-relaxed max-w-md drop-shadow-md font-light">
              Achieve flawless, skin-matching coverage with our hypoallergenic botanical formulas.<br/>
              <span className="font-semibold text-white mt-1 block">Experience clinical luxury and discover your perfect shade instantly.</span>
            </p>
          </motion.div>

          {/* CTA Row */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.6, ease: "easeOut" }}
            className="mt-8 lg:mt-10 flex flex-wrap items-center gap-4 sm:gap-6"
          >
            <button 
              onClick={onVTOOpen}
              data-analytics-id="hero-vto-cta"
              className="group bg-[#d4af37] hover:bg-[#b5952f] text-[#0a0a0a] px-6 sm:px-8 py-4 text-[11px] sm:text-xs tracking-widest uppercase font-black flex items-center gap-2 transition-colors shadow-lg"
            >
              DISCOVER YOUR SHADE
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
            <div className="hidden sm:flex items-center gap-3 border-l border-white/20 pl-6 ml-2">
              <Award className="w-8 h-8 text-amber-400/60" />
              <div className="flex flex-col">
                <span className="text-white/80 text-[10px] tracking-wider uppercase font-inter">Top-Rated</span>
                <span className="text-white/60 text-[10px] tracking-wider uppercase font-inter">Beauty Studio</span>
              </div>
            </div>
          </motion.div>

          {/* Stats Row */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.8, ease: "easeOut" }}
            className="mt-8 sm:mt-10 lg:mt-14 flex flex-wrap gap-6 sm:gap-12 lg:gap-16 pt-6 border-t border-white/10"
          >
            <div className="flex flex-col">
              <span className="font-inter text-white text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight drop-shadow-lg">250+</span>
              <span className="text-amber-400/70 text-[9px] sm:text-[10px] tracking-widest uppercase mt-2 font-inter">Botanical Ingredients</span>
            </div>
            <div className="flex flex-col">
              <span className="font-inter text-white text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight drop-shadow-lg">95%</span>
              <span className="text-amber-400/70 text-[9px] sm:text-[10px] tracking-widest uppercase mt-2 font-inter">Skin Match Rate</span>
            </div>
            <div className="flex flex-col">
              <span className="font-inter text-white text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight drop-shadow-lg">10+</span>
              <span className="text-amber-400/70 text-[9px] sm:text-[10px] tracking-widest uppercase mt-2 font-inter">Years in the Game</span>
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
