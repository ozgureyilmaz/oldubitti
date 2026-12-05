"use client";

import { useEffect } from "react";

export default function LegacyHomeLinks() {
  useEffect(() => {
    function redirect() {
      const { search, hash } = window.location;
      const params = new URLSearchParams(search);
      if (hash === "#demo" || hash === "#payment" || params.has("preset") || params.has("rehearsal")) {
        window.location.replace("/try" + search + hash);
      } else if (hash === "#home" || hash === "#proje" || hash === "#kaynak") {
        window.location.replace("/home" + search + (hash === "#kaynak" ? hash : ""));
      }
    }
    redirect();
    window.addEventListener("hashchange", redirect);
    return () => window.removeEventListener("hashchange", redirect);
  }, []);
  return null;
}
