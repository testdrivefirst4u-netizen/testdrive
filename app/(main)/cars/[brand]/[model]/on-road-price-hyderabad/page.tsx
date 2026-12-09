import type { Metadata } from "next";
import { CityOnRoadPage, cityMetadata, cityStaticParams } from "@/components/city-onroad-page";

export const revalidate = 3600;

interface Props { params: Promise<{ brand: string; model: string }> }

export function generateStaticParams() {
  return cityStaticParams("cars");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand, model } = await params;
  return cityMetadata("cars", brand, model);
}

export default async function Page({ params }: Props) {
  const { brand, model } = await params;
  return <CityOnRoadPage bucket="cars" brand={brand} model={model} />;
}
