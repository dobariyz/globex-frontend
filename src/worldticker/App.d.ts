// Type shim for the ported JavaScript screen (App.jsx).
import type { ComponentType } from "react";
import type { MarketSearch } from "./search";
declare const App: ComponentType<{
  search: MarketSearch;
  onSearchChange: (patch: Partial<MarketSearch>) => void;
}>;
export default App;
