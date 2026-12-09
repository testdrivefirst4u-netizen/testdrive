import { Car, Scale, Calculator, CalendarCheck } from "lucide-react";

// Honest, non-numeric value propositions (previously hard-coded, unverified stats).
const FEATURES = [
  { icon: Car,           title: "Explore Vehicles",  desc: "Browse new cars, bikes, EVs and commercial vehicles with prices and specs." },
  { icon: Scale,         title: "Compare Side by Side", desc: "Compare prices, features and specifications before you decide." },
  { icon: Calculator,    title: "Plan Your Budget",  desc: "Use the EMI calculator to estimate monthly payments." },
  { icon: CalendarCheck, title: "Book a Test Drive", desc: "Request a test drive at home or at a nearby dealer." },
];

export function StatsSection() {
  return (
    <section className="py-14 bg-gradient-to-br from-blue-950 to-blue-900">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
            Research, Compare and Test Drive
          </h2>
          <p className="text-blue-200 max-w-xl mx-auto text-sm">
            Compare prices, specs and book a test drive at home
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="group text-center bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-700/30 border border-blue-500/30 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300">
                  <Icon className="w-6 h-6 text-blue-200" />
                </div>
                <p className="text-lg font-bold text-white">{f.title}</p>
                <p className="text-blue-200 mt-1.5 text-sm">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
