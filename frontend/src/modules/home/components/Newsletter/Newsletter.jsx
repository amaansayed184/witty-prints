import React from 'react';
import { Container, Input, Button } from '../../../shared/components';
import { Mail, Send } from 'lucide-react';

export default function Newsletter() {
  return (
    <section className="py-8 animate-reveal" aria-label="Newsletter Subscription">
      <Container clean>
        <div className="bg-brand-950 text-white rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden shadow-xl shadow-brand-950/20 select-none">
          {/* Background circles */}
          <div className="absolute top-0 left-0 w-72 h-72 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
          <div className="absolute bottom-0 right-0 w-80 h-80 bg-accent-500/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="max-w-xl mx-auto space-y-6 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mx-auto text-accent-400">
              <Mail className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-white leading-tight">
                Be the first to shop new collections
              </h2>
              <p className="text-sm text-brand-300 font-sans max-w-sm mx-auto leading-relaxed">
                Get early access to new prints and exclusive festival collections before they sell out.
              </p>
            </div>

            <form className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto items-stretch sm:items-center pt-2" onSubmit={(e) => e.preventDefault()}>
              <Input
                type="email"
                placeholder="Enter your email address"
                leftIcon={<Mail className="w-4 h-4" />}
                className="bg-brand-900 border-brand-800 text-white"
                required
              />
              <Button 
                type="submit" 
                variant="secondary" 
                size="lg"
                rightIcon={<Send className="w-3.5 h-3.5" />}
                className="shrink-0"
              >
                Subscribe
              </Button>
            </form>
          </div>

        </div>
      </Container>
    </section>
  );
}
