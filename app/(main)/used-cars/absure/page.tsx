import { permanentRedirect } from "next/navigation";

// This page used a third party's brand name ("abSure") and is retired; send old links to the listings.
export default function AbsureRedirect() {
  permanentRedirect("/used-cars/explore");
}
