"use client";

import { createContext, useContext, type ReactNode } from "react";
import { getContent, type Content, type Lang } from "./content";

const Ctx = createContext<{ lang: Lang; c: Content }>({ lang: "en", c: getContent("en") });

/** Gives client components (the game layer) the text for the current language. */
export function ContentProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <Ctx.Provider value={{ lang, c: getContent(lang) }}>{children}</Ctx.Provider>;
}

export const useContent = () => useContext(Ctx);
