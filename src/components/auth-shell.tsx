import { LogoMark } from "@/components/logo-mark";
import {
  Camera,
  Landmark,
  MapPin,
  Mountain,
  Users,
  Wallet,
  Waves,
} from "lucide-react";

const PERKS = [
  { icon: MapPin, text: "See every stop pinned on the map" },
  { icon: Wallet, text: "Track your total trip budget" },
  { icon: Users, text: "Plan together — owners, editors, viewers" },
];

const CHIPS = [
  { name: "Japan", icon: Landmark, rotate: "-rotate-2" },
  { name: "Bali", icon: Waves, rotate: "rotate-1" },
  { name: "Mt. Cook", icon: Mountain, rotate: "-rotate-1" },
  { name: "Queenstown", icon: Camera, rotate: "rotate-2" },
];

/**
 * Split auth layout: green gradient brand panel + form.
 * On mobile the panel becomes a banner above the form.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-3xl border shadow-xl md:grid-cols-[1fr_1.05fr]">
      <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-green-700 p-6 text-white sm:p-8">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        <div aria-hidden className="absolute -right-20 -top-20 size-64 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-24 -left-16 size-56 rounded-full bg-white/10" />
        <div
          aria-hidden
          className="absolute right-10 top-24 size-24 rounded-full border-2 border-dashed border-white/25"
        />

        <div className="relative flex h-full flex-col">
          <div className="flex items-center gap-2 font-semibold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-white/15">
              <LogoMark className="size-7 text-white" />
            </span>
            Route<span className="text-emerald-200">ly</span>
          </div>

          <div className="mt-8 md:mt-auto">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Your next adventure starts here
            </h2>
            <p className="mt-2 max-w-sm text-white/80">
              Plan day by day, drag activities between days, and watch your trip come together on
              the map.
            </p>

            <ul className="mt-6 hidden flex-col gap-3 text-sm md:flex">
              {PERKS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>

            <div className="mt-8 hidden flex-wrap gap-2 md:flex" aria-hidden>
              {CHIPS.map(({ name, icon: Icon, rotate }) => (
                <span
                  key={name}
                  className={`inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-sm font-medium backdrop-blur-sm transition-transform hover:rotate-0 ${rotate}`}
                >
                  <Icon className="size-3.5" />
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center bg-background px-6 py-8 sm:px-10 sm:py-10">
        {children}
      </div>
    </div>
  );
}
