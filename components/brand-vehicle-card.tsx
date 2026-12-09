import Image from "next/image";
import Link from "next/link";
import { Zap, Star, Droplets, Wind, Gauge, BatteryCharging, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/price";

// A server-renderable equivalent of components/car-grid.tsx's vehicle card — that
// component fetches client-side, so nothing in it is ever in the initial server HTML.
// Brand pages need real content in server HTML for it to count for SEO.

export interface BrandCardVehicle {
  name: string;
  slug: string;
  priceMin: number | null;
  priceDisplay: string | null;
  bodyType: string | null;
  isPopular: boolean;
  isElectric: boolean;
  featured: boolean;
  availabilityStatus: string;
  category: { name: string } | null;
  images: Array<{ url: string }>;
  variants: Array<{ fuelType: string | null; transmission: string | null; mileage: string | null; range: string | null }>;
}

function FuelIcon({ fuelType }: { fuelType: string }) {
  const ft = fuelType.toLowerCase();
  if (ft.includes("electric") || ft === "ev") return <Zap className="w-3 h-3 text-teal-500" />;
  if (ft.includes("cng") || ft.includes("lpg")) return <Wind className="w-3 h-3 text-green-500" />;
  return <Droplets className="w-3 h-3 text-blue-400" />;
}

export function BrandVehicleCard({ vehicle, href }: { vehicle: BrandCardVehicle; href: string }) {
  const v = vehicle;
  const variant = v.variants[0];
  const img = v.images[0]?.url || "/placeholder.svg";
  const isEV = v.isElectric;

  return (
    <div className="group rounded-2xl border border-slate-100 bg-white shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col">
      <div className="relative h-48 bg-slate-50 overflow-hidden">
        <Image
          src={img} alt={v.name} fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {v.featured && (
            <Badge className="bg-amber-400 text-amber-900 border-0 text-xs">
              <Star className="w-2.5 h-2.5 mr-0.5 fill-current" />Featured
            </Badge>
          )}
          {v.isPopular && !v.featured && (
            <Badge className="bg-blue-700 text-white border-0 text-xs">Popular</Badge>
          )}
          {isEV && (
            <Badge className="bg-teal-500 text-white border-0 text-xs">
              <Zap className="w-2.5 h-2.5 mr-0.5" />EV
            </Badge>
          )}
        </div>
        {v.availabilityStatus === "upcoming" && (
          <div className="absolute bottom-0 left-0 right-0 bg-amber-500/90 text-white text-center text-xs py-1 font-medium">
            Coming Soon
          </div>
        )}
        {v.availabilityStatus === "discontinued" && (
          <div className="absolute bottom-0 left-0 right-0 bg-slate-700/90 text-white text-center text-xs py-1 font-medium">
            Discontinued
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-bold text-slate-900 text-base leading-tight mb-1 group-hover:text-blue-700 transition-colors">
          {v.name}
        </h3>
        <p className="text-lg font-bold text-blue-700 mb-3">
          {v.priceDisplay || (formatPrice(v.priceMin) || "Price on request")}
        </p>

        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-500 mb-4">
          {variant?.fuelType && (
            <div className="flex items-center gap-1.5">
              <FuelIcon fuelType={variant.fuelType} />
              <span>{variant.fuelType}</span>
            </div>
          )}
          {variant?.transmission && (
            <div className="flex items-center gap-1.5">
              <Settings2 className="w-3 h-3 text-slate-400" />
              <span>{variant.transmission}</span>
            </div>
          )}
          {(variant?.mileage || variant?.range) && (
            <div className="flex items-center gap-1.5 col-span-2">
              {isEV ? <BatteryCharging className="w-3 h-3 text-teal-500" /> : <Gauge className="w-3 h-3 text-slate-400" />}
              <span>{isEV ? `Range: ${variant.range || "—"}` : `Mileage: ${variant.mileage || "—"}`}</span>
            </div>
          )}
          {(v.bodyType || v.category?.name) && (
            <span className="col-span-2 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg text-center text-slate-400">
              {v.bodyType || v.category?.name}
            </span>
          )}
        </div>

        <div className="flex gap-2 mt-auto">
          <Link href={href} className="flex-1">
            <Button variant="outline" className="w-full h-9 text-sm border-blue-100 text-blue-700 hover:bg-blue-50 hover:border-blue-300">
              View Details
            </Button>
          </Link>
          <Link href={`${href}#get-quote`} className="flex-1">
            <Button className="w-full h-9 text-sm bg-blue-700 hover:bg-blue-800 text-white">
              Get Quote
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
