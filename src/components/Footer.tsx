// File: src/components/Footer.tsx
import React from 'react';

const Footer: React.FC<{ isDarkMode?: boolean }> = () => {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-black border-t border-zinc-900 pt-16 pb-8 text-zinc-300 text-xs mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-zinc-900">
        <div className="md:col-span-3 space-y-4">
          <h4 className="font-serif text-[#fbbf24] uppercase tracking-wider text-xs font-bold">About Us</h4>
          <p className="leading-relaxed text-[11px] text-zinc-300">
            Profuse Beauty is a premium South African cosmetics brand formulated by professional makeup artists to provide high-definition, hypoallergenic coverage.
          </p>
          <div className="space-y-1 font-mono text-[10px] text-zinc-200">
            <p>
              <span aria-hidden="true">✉️ </span>Email:{' '}
              <a href="mailto:info@profusebeauty.co.za" className="underline decoration-zinc-600 underline-offset-2 hover:text-white">
                info@profusebeauty.co.za
              </a>
            </p>
            <p>
              <span aria-hidden="true">📞 </span>Phone:{' '}
              <a href="tel:+27812355910" className="underline decoration-zinc-600 underline-offset-2 hover:text-white">
                081 235 5910
              </a>
            </p>
          </div>
        </div>

        <div className="md:col-span-3 space-y-4">
          <h4 className="font-serif text-[#fbbf24] uppercase tracking-wider text-xs font-bold">Our Services</h4>
          <ul className="space-y-2 text-[11px] text-zinc-300">
            <li><a href="/#bento-modules" className="hover:text-white transition-colors">Make-up Workshops</a></li>
            <li><a href="/terms" className="hover:text-white transition-colors">Conditions of Sales</a></li>
            <li><a href="/privacy" className="hover:text-white transition-colors">Privacy Policy (POPIA compliant)</a></li>
            <li><a href="/terms#returns-and-refunds" className="hover:text-white transition-colors">Returns &amp; Refunds</a></li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-4">
          <h4 className="font-serif text-[#fbbf24] uppercase tracking-wider text-xs font-bold">Useful Links</h4>
          <ul className="space-y-2 text-[11px] text-zinc-300">
            <li><a href="/terms#delivery-and-shipping" className="hover:text-white transition-colors">Fast Shipping (3PL partners)</a></li>
            <li><a href="/terms#orders-and-payment" className="hover:text-white transition-colors">Secure Payments (Payfast, EFT &amp; Ozow)</a></li>
            <li><a href="/terms#returns-and-refunds" className="hover:text-white transition-colors">30-Day Return Policy</a></li>
            <li><a href="/affiliate" className="hover:text-white transition-colors">Business Development</a></li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-4">
          <h4 className="font-serif text-[#fbbf24] uppercase tracking-wider text-xs font-bold">Get 10% Off</h4>
          <p className="leading-relaxed text-[11px] text-zinc-300">Subscribe for instant access to pro-MUA kit drops and safety diagnostics.</p>
          <form
            className="flex"
            onSubmit={(event) => {
              event.preventDefault();
              alert('Check your inbox for your 10% discount code!');
            }}
          >
            <label htmlFor="footer-newsletter-email" className="sr-only">Email address for newsletter</label>
            <input
              id="footer-newsletter-email"
              type="email"
              required
              autoComplete="email"
              placeholder="Enter your email"
              className="bg-zinc-900 border border-zinc-700 p-2 text-xs text-white outline-none w-full placeholder:text-zinc-400 focus:border-[#fbbf24]"
            />
            <button
              type="submit"
              className="bg-[#fbbf24] text-black font-bold px-3 py-2 text-xs tracking-wider uppercase hover:bg-[#f3e5ab] transition-colors"
            >
              Join
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 flex flex-col md:flex-row justify-between items-center text-[10px] text-zinc-400 space-y-4 md:space-y-0">
        <span>🔒 Secure checkout with SSL encryption and Turnstile protection.</span>
        <div className="text-center">
          <p>Copyright © {year} Profuse Beauty Cosmetics. Created by HappyHunterDigital.com</p>
          <div className="space-x-2 mt-1">
            <a href="/privacy" className="hover:text-white underline decoration-zinc-600 underline-offset-2">Privacy Policy</a>
            <span aria-hidden="true">|</span>
            <a href="/terms" className="hover:text-white underline decoration-zinc-600 underline-offset-2">Terms &amp; Conditions</a>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => document.dispatchEvent(new Event('hh:open-consent'))}
              className="hover:text-white underline decoration-zinc-600 underline-offset-2"
            >
              Cookie settings
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
