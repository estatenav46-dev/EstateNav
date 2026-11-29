'use client';

import { createContext, useContext } from 'react';
import type { Property } from '@/lib/data/types';

// The home page's listings, sent to the browser once and shared by the sections that need them
// (hero search, saved homes, picks for you). Passed to each section as a prop, React serialised
// a separate copy for some of them, roughly doubling the page.
const HomeCatalogueContext = createContext<Property[]>([]);

export function HomeCatalogue({ properties, children }: { properties: Property[]; children: React.ReactNode }) {
  return <HomeCatalogueContext.Provider value={properties}>{children}</HomeCatalogueContext.Provider>;
}

export const useHomeCatalogue = () => useContext(HomeCatalogueContext);
